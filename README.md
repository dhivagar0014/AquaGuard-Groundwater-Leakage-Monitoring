# AquaGuard Groundwater Leakage Monitor

## Hardware

- Raspberry Pi Pico / RP2040
- 2 x YF-S-201 flow sensors
- 5V supply; use an appropriate voltage divider or level shifter between the sensors and RP2040 GPIO
- Sensor A (inlet): GPIO 14
- Sensor B (outlet): GPIO 15

YF-S-201 pulse output varies slightly by sensor and supply. Calibrate `PULSES_PER_LITER` in `main.py` using a measured 1-liter volume before installation.

## Run the dashboard
### Live Website

[Open AquaGuard Website](https://dhivagar0014.github.io/AquaGuard-Groundwater-Leakage-Monitoring/)
Open `index.html` in Chrome or Edge. It starts in demo mode and continuously generates sample flow data.

The demo is configured as an Erode-to-Chennai monitoring corridor:

- Pipeline distance: 400 km
- Planned sensor positions: 30
- Intended spacing: 2 km
- Currently connected: 2 YF-S201 sensors through one RP2040

To view real sensor readings:

1. Install MicroPython on the RP2040 and copy `main.py` to it.
2. Connect the sensors at the inlet and outlet.
3. Click **Connect RP2040**.
4. Select the Pico serial port in Chrome.

The page reads JSON lines such as `{"flowA":4.82,"flowB":4.74,"leak":0.08}` over USB serial at 115200 baud.

## Software alerts and estimated location

- Enter each connected sensor's kilometer position from Erode under **Leak location segment**. The values are saved in this browser.
- A flow difference of 5–15% is recorded as a warning; above 15% raises an emergency alert.
- Click **Enable notifications** to allow browser notifications. The dashboard must remain open for alerts.
- Recent leak, recovery, sensor connection, and position-change events are saved in this browser's local storage.
- With only two flow sensors, the dashboard can identify the segment between those sensors, not an exact leak point. The 30 planned nodes are not live readings unless connected telemetry is supplied.

## Leakage logic

The dashboard calculates leakage as:

`leakage = Sensor A flow - Sensor B flow`

- Normal: less than 5%
- Warning: 5% to 15%
- Critical: above 15%
