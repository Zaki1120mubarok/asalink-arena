USE dolan;

ALTER TABLE soal
  ADD COLUMN jawaban_acuan TEXT NULL AFTER pembahasan,
  ADD COLUMN kata_kunci_tts VARCHAR(255) NULL AFTER jawaban_acuan;
