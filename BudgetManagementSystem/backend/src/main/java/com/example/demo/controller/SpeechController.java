package com.example.demo.controller;

import com.google.cloud.speech.v1.*;
import com.google.cloud.texttospeech.v1.*;
import com.google.protobuf.ByteString;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.Base64;

@RestController
@RequestMapping("/api/speech")
@CrossOrigin(origins = "http://localhost:3000")
public class SpeechController {

    private static final long MAX_SYNC_AUDIO_SIZE_BYTES = 10 * 1024 * 1024;
    private static final int MAX_SYNC_TEXT_CHARS = 5000;

    // --- Speech-to-Text Endpoint ---
    @PostMapping("/recognize")
    public ResponseEntity<?> recognizeSpeech(
            @RequestParam("audio") MultipartFile audioFile,
            @RequestParam("langCode") String langCode) {

        if (audioFile.isEmpty()) {
            return new ResponseEntity<>("No audio file provided", HttpStatus.BAD_REQUEST);
        }

        if (audioFile.getSize() > MAX_SYNC_AUDIO_SIZE_BYTES) {
            String errorMsg = "Audio file size (" + audioFile.getSize() + " bytes) exceeds the 10MB limit for synchronous recognition. Use GCS and Asynchronous API for large files.";
            return new ResponseEntity<>(errorMsg, HttpStatus.BAD_REQUEST);
        }

        try (SpeechClient speechClient = SpeechClient.create()) {
            ByteString audioBytes = ByteString.copyFrom(audioFile.getBytes());

            RecognitionConfig config = RecognitionConfig.newBuilder()
                    .setEncoding(RecognitionConfig.AudioEncoding.WEBM_OPUS)
                    .setSampleRateHertz(48000)
                    .setLanguageCode(langCode)
                    .build();

            RecognitionAudio audio = RecognitionAudio.newBuilder()
                    .setContent(audioBytes)
                    .build();

            RecognizeResponse response = speechClient.recognize(config, audio);
            StringBuilder transcriptBuilder = new StringBuilder();
            for (SpeechRecognitionResult result : response.getResultsList()) {
                SpeechRecognitionAlternative alternative = result.getAlternativesList().get(0);
                transcriptBuilder.append(alternative.getTranscript());
            }

            return ResponseEntity.ok(new SpeechResponse(transcriptBuilder.toString()));

        } catch (Exception e) {
            e.printStackTrace();
            String errorMsg = "Speech recognition failed: " + e.getMessage();
            return new ResponseEntity<>(errorMsg, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // --- Text-to-Speech Endpoint ---
    @PostMapping(value = "/synthesize", produces = "audio/mpeg")
    public ResponseEntity<byte[]> synthesizeSpeech(@RequestBody TextToSpeechRequest request) {

        if (request.getText() == null || request.getText().length() == 0) {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }
        if (request.getText().length() > MAX_SYNC_TEXT_CHARS) {
            String errorMsg = "Text exceeds " + MAX_SYNC_TEXT_CHARS + " character limit for synchronous synthesis.";
            return new ResponseEntity<>(errorMsg.getBytes(), HttpStatus.BAD_REQUEST);
        }

        try (TextToSpeechClient textToSpeechClient = TextToSpeechClient.create()) {
            SynthesisInput input = SynthesisInput.newBuilder().setText(request.getText()).build();

            VoiceSelectionParams voice = VoiceSelectionParams.newBuilder()
                    .setLanguageCode(request.getLangCode())
                    .setSsmlGender(SsmlVoiceGender.NEUTRAL)
                    .build();

            AudioConfig audioConfig = AudioConfig.newBuilder()
                    .setAudioEncoding(AudioEncoding.MP3)
                    .build();

            SynthesizeSpeechResponse response = textToSpeechClient.synthesizeSpeech(input, voice, audioConfig);

            ByteString audioContents = response.getAudioContent();

            return ResponseEntity.ok(audioContents.toByteArray());

        } catch (Exception e) {
            e.printStackTrace();
            String errorMsg = "Text-to-Speech failed: " + e.getMessage();

            // **FIXED LINE**
            // Explicitly returning byte[] to satisfy ResponseEntity<byte[]> type
            return new ResponseEntity<byte[]>(errorMsg.getBytes(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}

// --- Helper classes for request/response ---
class SpeechResponse {
    private String transcript;
    public SpeechResponse(String transcript) { this.transcript = transcript; }
    public String getTranscript() { return transcript; }
    public void setTranscript(String transcript) { this.transcript = transcript; }
}

class TextToSpeechRequest {
    private String text;
    private String langCode;
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public String getLangCode() { return langCode; }
    public void setLangCode(String langCode) { this.langCode = langCode; }
}