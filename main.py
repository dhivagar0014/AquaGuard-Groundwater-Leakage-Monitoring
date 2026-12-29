# RP2040 / Raspberry Pi Pico - MicroPython
# YF-S-201 sensor A: GPIO 14
# YF-S-201 sensor B: GPIO 15

from machine import Pin
import time
import ujson

SENSOR_A_PIN = 14
SENSOR_B_PIN = 15
PULSES_PER_LITER = 450
REPORT_INTERVAL_MS = 1000

pins = (
    Pin(SENSOR_A_PIN, Pin.IN, Pin.PULL_UP),
    Pin(SENSOR_B_PIN, Pin.IN, Pin.PULL_UP),
)
pulses = [0, 0]
last_state = [pins[0].value(), pins[1].value()]
last_report = time.ticks_ms()


def read_sensors():
    global pulses, last_state
    for index, pin in enumerate(pins):
        state = pin.value()
        if last_state[index] == 1 and state == 0:
            pulses[index] += 1
        last_state[index] = state


while True:
    read_sensors()
    now = time.ticks_ms()

    if time.ticks_diff(now, last_report) >= REPORT_INTERVAL_MS:
        elapsed_seconds = time.ticks_diff(now, last_report) / 1000.0

        liters_a = pulses[0] / PULSES_PER_LITER
        liters_b = pulses[1] / PULSES_PER_LITER
        flow_a = liters_a * 60.0 / elapsed_seconds
        flow_b = liters_b * 60.0 / elapsed_seconds

        packet = {
            "flowA": round(flow_a, 3),
            "flowB": round(flow_b, 3),
            "leak": round(max(0.0, flow_a - flow_b), 3),
        }
        print(ujson.dumps(packet))

        pulses = [0, 0]
        last_report = now
