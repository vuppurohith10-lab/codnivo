# Capture a button press

1. In a fresh guest session open the [Arduino sandbox](https://codnivo.in/?page=compiler&track=arduino). Keep the default Uno circuit and select **Start**.
2. Open **Signal inspector**. Select **D2** if it is off. Check that its live value is 1. If an old recording is frozen, choose **New capture**.
3. Choose **Record on board**. Wait half a second, hold the button for about half a second and release it. You can focus the button and hold Space instead.
4. Wait five seconds. Reopen **Signal inspector**. Look for **Frozen**, two edges and a minimum of 0 and maximum of 1. Export the CSV.

The input's pull-up holds D2 high while the switch is open. Pressing connects it to ground, so the dip is the press. Find the D2 column and follow it down from 1 to 0 and back to 1. D2_max is the scale, not the reading. Subtract elapsed_ms at the first 0 from elapsed_ms at the first subsequent 1 to estimate the hold time. For example, 500 ms and 950 ms imply about 450 ms.

The inspector samples displayed state at roughly 50 ms intervals. Very short pulses may fall between samples. Try a longer press if you see no change. Check that you recorded the correct pin and waited for capture to finish.

Verified in Chrome on an Intel Iris Xe laptop using a 390 px viewport. See [the automated capture](../tests/academy-browser.js) and [the hardware log](hardware-comparison.md).
