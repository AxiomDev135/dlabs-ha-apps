# Small Python app: renders the show and sends frames to the Govee lights over LAN (UDP 4003).
FROM python:3.12-alpine
RUN pip install --no-cache-dir paho-mqtt==2.1.0
COPY engine.py /engine.py
CMD ["python3", "-u", "/engine.py"]
