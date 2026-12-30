# Embedded systems from GPIO to Linux

Choose **Embedded systems · GPIO to Linux** in [Learning](https://codnivo.in/?page=library&view=learning). The 31 steps build toward a sensor monitor. Use each lesson's Notes to predict a result, change one input and explain the difference.

1. **Inputs.** [Swap a pair of bytes](https://codnivo.in/?lesson=94&tab=notes), [capture a button](first-signal.md) and [model a divider](https://codnivo.in/?page=arduino&lab=6&tab=notes). With 3 V and two 1 kΩ resistors, predict 1.5 V. Double the lower resistance and check for 2 V. Disconnect the reference and explain why the model stops.
2. **Sampling.** Set an ESP32 dial to 2048 out of 4095. Switch to 10-bit reads and expect 512 out of 1023. Report ADC counts and scale together. The simulator does not emulate Wi-Fi contention on ADC2. The four MCU labs support Wire address probes. endTransmission returns 0 for a supported attached address and 2 for an absent address. Raw register data is unavailable. requestFrom, available and read return 0. Use the supported device libraries for simulated readings.
3. **Timing.** [Debug a ring buffer](https://codnivo.in/?lesson=153&tab=notes). Explain why a four-slot ring can hold only three entries with this full check. Compare Pico cooperative scheduling with independent hardware cores. The simulator rejects setup1 and loop1. Continue with STM32 timers, interrupts and DMA. Record which work can wait until the main loop.
4. **Linux.** Open the [Pi sandbox](https://codnivo.in/?page=compiler&track=rpi). Use **Pi Screen** for the preview or **Linux** for a real Bash prompt. Wait for **Ready**. Use the editor below the terminal and **Run Bash** to run a script with the argument sensor-1. The Python Run button controls a separate circuit.

## Two terminals

The preview supports help, run, python main.py, python3 main.py, stop, clear, ls, cat main.py, gpio readall, pin commands, uname -a, neofetch, date, whoami, hostname, pwd, echo, reboot and power off. Use Linux for processes, shell variables, scripts, redirection, pipes and command status. The virtual CPU is x86. ARM binaries and Raspberry Pi OS drivers require a different environment.

## Process experiment

Predict which number will stay the same. Type these three commands in the Linux console, then repeat the last two.

```bash
echo "shell=$$"
bash -c 'echo "device=$1 pid=$$ parent=$PPID"; exit 7' lab sensor-1
echo "$?"
```

One possible transcript follows. Your numbers will vary.

```text
shell=410
device=sensor-1 pid=413 parent=410
7
device=sensor-1 pid=414 parent=410
7
```

The child reports its parent shell's PID. The first word after the command supplies $0, then sensor-1 supplies $1. Single quotes delay expansion until the child runs. Check status immediately because the next command replaces it. Use the **Processes** example to find the relationship in ps.

Try `cat reading` before the file exists. The program asks the kernel to open the path. The kernel reports ENOENT, cat prints an error and returns nonzero. Run `echo 42 > reading`, then `cat reading` and `echo "$?"`. You should see 42 then 0.

**Capstone.** Start a Python circuit. Select **GPIO snapshot** in Linux and run it. Change the input and run again. Save each copy of ~/gpio.tsv under a different name before the next run. Compare them with diff. Explain why a press that ends before the second run may disappear. Inputs are sampled when you click Run Bash. The script can update virtual LEDs during a run. No physical pins or account files are mounted.

**Drive the board from Bash**

1. Stop Python. Open the Traffic light example and select Linux. Choose Blink a wired LED and press Run Bash, then Watch in 3D.
2. Return to Linux. Try the following script in My script with a wired LED on BCM 17. The read shows the starting value. The later writes change the simulated circuit.

```bash
echo "Starting level $(gpio_read 17)"
gpio_write 17 1 || exit 1
sleep 1
gpio_write 17 0
```

3. Try Button input with the Button to LED script. Toggle the button sample and run again. Compare this with [polling and interrupts](https://codnivo.in/?page=os&lesson=72).
4. Save .sh exports the editor contents. Open .sh loads a text draft without running it. Codnivo adds the simulator helpers to the guest script during Run Bash. These functions are specific to this simulator. Real Pi GPIO requires the appropriate hardware libraries.

**Recovery.** Use Ctrl+C for a busy foreground command. Reset VM discards guest files and starts a clean session. Reloading loses unsaved scripts. Never enter secrets. Use Pi Screen and the transcript above if the guest cannot start. See [rebuild instructions and licenses](../apps/pi-lab/linux/README.md).

## From recipe to image

This paper exercise targets Yocto Project 5.0 Scarthgap with qemux86-64. No Yocto image was built or booted for this lab. Use the [recipe guide](https://docs.yoctoproject.org/5.0/dev-manual/new-recipe.html) for a real build. A layer provides capture_1.0.bb. Its do_install task puts capture under ${D}${bindir}. The image manifest below is a simplified example.

```text
base-files x86_64
busybox    x86_64
```

Why is /usr/bin/capture missing? The image did not select the package. Check that the layer is enabled and the recipe is visible. Add `IMAGE_INSTALL:append = " capture"` in local.conf, rebuild the image and verify capture appears in the manifest and prints 42 on the target. A real Pi target also requires its machine configuration and board support layer.
