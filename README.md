# The Listening Gallery
A classroom noise meter disguised as Leonardo da Vinci’s Mona Lisa in a gold frame.

Open the site over HTTPS on GitHub Pages, or run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`. Use a current Chrome, Edge, Firefox or Safari; microphone permissions may be restricted by school devices. No installation, services or API keys. The project is static.

1. Click **Start microphone** and allow access. For USB, connect your mic and select it from the input list.
2. Keep the room quiet during the ten-second calibration.
3. A clap should not change the painting. Keep the room above the threshold for three seconds and the expression starts to change. It gradually recovers when the noise subsides.
4. Use **Try without a mic** to demonstrate the same behavior with the slider. Change the threshold in **Classroom experiment**.

The page measures relative loudness from short live sample windows with the Web Audio API. It does not record, transmit or store audio, use speech recognition, or identify who made a sound. The meter is not a calibrated sound pressure meter. Check with the teacher before using the microphone in class. Stop the microphone with the button when done.

Artwork: Leonardo da Vinci, Mona Lisa, [public domain via Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mona_Lisa.jpg).
