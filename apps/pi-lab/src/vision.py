"""Small BGR-frame API backed by the local OpenCV Zoo ONNX models."""
import cv2
import numpy as np
from collections import namedtuple

Detection = namedtuple("Detection", "label confidence x y w h")
_labels = ("person|bicycle|car|motorcycle|airplane|bus|train|truck|boat|traffic light|"
           "fire hydrant|stop sign|parking meter|bench|bird|cat|dog|horse|sheep|cow|"
           "elephant|bear|zebra|giraffe|backpack|umbrella|handbag|tie|suitcase|frisbee|"
           "skis|snowboard|sports ball|kite|baseball bat|baseball glove|skateboard|surfboard|"
           "tennis racket|bottle|wine glass|cup|fork|knife|spoon|bowl|banana|apple|sandwich|"
           "orange|broccoli|carrot|hot dog|pizza|donut|cake|chair|couch|potted plant|bed|"
           "dining table|toilet|tv|laptop|mouse|remote|keyboard|cell phone|microwave|oven|"
           "toaster|sink|refrigerator|book|clock|vase|scissors|teddy bear|hair drier|toothbrush").split("|")


def _report(model, items, start):
    summary = {"model":model, "ms":round(1000*(time.perf_counter()-start)),
               "items":[d._asdict() for d in items[:32]]}
    sim_io.display("vision",json.dumps(summary).encode())
    return items


def _threshold(value, default):
    return value if value is not None else (_sample("camera",2)/100 or default)


class ObjectDetector:
    def __init__(self, threshold=None):
        self.net = cv2.dnn.readNetFromONNX("/models/nanodet.onnx")
        self.threshold = threshold

    def detect(self, frame):
        start = time.perf_counter()
        cutoff = _threshold(self.threshold, .4)
        h,w = frame.shape[:2]
        ratio = 416/max(h,w)
        width,height = max(1,round(w*ratio)),max(1,round(h*ratio))
        left,top = (416-width)//2,(416-height)//2
        square = np.zeros((416,416,3),np.float32)
        square[top:top+height,left:left+width] = cv2.resize(frame,(width,height))[:,:,::-1]
        square -= (103.53,116.28,123.675)
        square /= (57.375,57.12,58.395)
        self.net.setInput(cv2.dnn.blobFromImage(square))
        outputs = self.net.forward(self.net.getUnconnectedOutLayersNames())
        heads = {(a.shape[-2],a.shape[-1]): a.reshape(-1,a.shape[-1]) for a in outputs}
        boxes, scores, classes = [], [], []
        for (count,channels), probs in heads.items():
            if channels != 80: continue
            side = math.isqrt(count)
            stride = 416//side
            confidence = probs.max(axis=1)
            keep = np.flatnonzero(confidence >= cutoff)
            if not len(keep): continue
            # Four distributions of eight possible distances to each box edge.
            logits = heads[count,32][keep].reshape(-1,4,8)
            weights = np.exp(logits-logits.max(axis=2,keepdims=True))
            offsets = (weights @ np.arange(8,dtype=np.float32))/weights.sum(axis=2)*stride
            for index, (dl,dt,dr,db) in zip(keep, offsets):
                x = (int(index)%side+.5)*stride-.5-left
                y = (int(index)//side+.5)*stride-.5-top
                x0,y0 = max(0,int((x-dl)/ratio)),max(0,int((y-dt)/ratio))
                x1,y1 = min(w,int((x+dr)/ratio)),min(h,int((y+db)/ratio))
                if x1<=x0 or y1<=y0: continue
                boxes.append([x0,y0,x1-x0,y1-y0])
                scores.append(float(confidence[index]))
                classes.append(int(probs[index].argmax()))
        items=[]
        if boxes:
            for i in cv2.dnn.NMSBoxesBatched(boxes,scores,classes,cutoff,.5):
                items.append(Detection(_labels[classes[i]],scores[i],*boxes[i]))
        return _report("NanoDet",items,start)


class FaceDetector:
    def __init__(self, threshold=None):
        self.net = cv2.FaceDetectorYN.create("/models/yunet.onnx","",(320,320))
        self.threshold = threshold

    def detect(self, frame):
        start = time.perf_counter()
        h,w = frame.shape[:2]
        scale = 320/max(h,w)
        width,height = max(32,round(w*scale)),max(32,round(h*scale))
        self.net.setInputSize((width,height))
        self.net.setScoreThreshold(_threshold(self.threshold,.65))
        _,faces = self.net.detect(cv2.resize(frame,(width,height)))
        items=[]
        if faces is not None:
            for x,y,bw,bh,*rest in faces:
                items.append(Detection("face",float(rest[-1]),round(float(x)*w/width),
                    round(float(y)*h/height),round(float(bw)*w/width),round(float(bh)*h/height)))
        return _report("YuNet",items,start)


def draw_detections(frame,items):
    for label,confidence,x,y,w,h in items:
        color=(118,247,70)
        cv2.rectangle(frame,(x,y),(x+w,y+h),color,2)
        text=f"{label} {confidence:.0%}"
        tw=cv2.getTextSize(text,cv2.FONT_HERSHEY_SIMPLEX,.5,1)[0][0]+10
        x=max(0,min(x,frame.shape[1]-tw))
        y=max(22,y)
        cv2.rectangle(frame,(x,y-22),(x+tw,y),color,-1)
        cv2.putText(frame,text,(x+5,y-6),cv2.FONT_HERSHEY_SIMPLEX,.5,(22,27,32),1,cv2.LINE_AA)
    return frame


_module("codnivo_vision",ObjectDetector=ObjectDetector,FaceDetector=FaceDetector,
        Detection=Detection,draw=draw_detections,labels=tuple(_labels))
