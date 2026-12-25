# Stem-to-MIDI Studio (Tam Sürüm: Aşama 1–5)

**Stem-to-MIDI Studio**, AI ile üretilmiş veya karışık ses stem dosyalarını (`.wav`, `.mp3`) analiz ederek **FL Studio** için çok kanallı `.mid` (MIDI) dosyalarına dönüştüren ve her sesi DAW içinde sıfırdan nasıl üreteceğinizi adım adım anlatan %100 yerel (offline) bir stüdyo uygulamasıdır.

---

## Tüm Özellikler (Aşama 1 – 5)

### Aşama 1: Çekirdek Transkripsiyon + Canlı Piano Roll
- **Tek Seferlik Model Çalıştırma:** Ses yüklendiğinde Spotify Basic Pitch (ONNX) modeli en hassas ayarlarla yalnızca bir kez çalışır. Tüm ayarlar önbellekten anında uygulanır.
- **Canlı Piano Roll:** Korunan notalar renkli, elenen notalar **soluk gri (faded gray)** olarak görünür (`X kept / Y removed` canlı sayacı).
- **A/B Dinleme & Çoklu Synth Filtreleme:** Hem `B: MIDI (Tone.js)` modunda hem de **`A: Orijinal Stem`** modunda (Web Audio API dinamik frekans/zaman filtresiyle) istediğiniz Synth katmanlarını (`1`, `2`, `3`, `4` çoklu seçimle) birlikte veya tek başına dinleyebilirsiniz.
- **FL Studio Sürükle-Bırak:** Mor kutuyu tutup doğrudan FL Studio'ya veya Masaüstüne sürükleyebilirsiniz.

### Aşama 2: Hassasiyet Sistemi & Değerlendirme Betiği (`evaluate.py`)
- **Profiller ve Gelişmiş (Advanced) Panel:** `Clean`, `Balanced` ve `Sensitive` profilleri Basic Pitch'in `onset_threshold`, `frame_threshold`, `minimum_note_length` ve algılanan `min/max frequency` sürgülerini otomatik doldurur.
- **Hızlı Yeniden Hesaplama:** Eşik sürgüleri değiştiğinde model tekrar çalışmaz; önbellekteki matrisler üzerinden ~100ms debounce ile yeniden hesaplanır (`⏳ Güncelleniyor...`).
- **Nota Güven Görünümü:** Daha yüksek güvenli notalar daha koyu/dolgun çizilir.

### Aşama 3: Tek Synth Stem'i İçindeki Synth'leri Ayırma
- **K-Means Kümeleme (`scikit-learn`):** Her nota için spektral merkez (spectral centroid), 13 MFCC ortalaması, süre, perde (pitch) ve stereo pan çıkarılır, normalize edilir ve `2–4` ayrı synth katmanına kümelenir.
- **Manuel Düzeltme:** Piano Roll'da notaya tıklayarak veya `Alt + Sürükle` ile çoklu nota seçerek başka bir Synth kanalına (`Synth 1..4`) taşıyabilirsiniz.
- **Çok Kanallı MIDI & Ayrı `.mid` (.zip) Çıktısı:** Hem tek MIDI dosyasında ayrı kanallar (`Synth 1`, `Synth 2`...) hem de `.zip` içinde ayrı `.mid` dosyaları olarak indirebilirsiniz.

### Aşama 4: Davullar (Drums)
- **Onset Tespiti & 100ms Sınıflandırma:** `librosa` ile vuruş başlangıçları tespit edilir (`delta`, `wait`, `pre_max`, `post_max` Gelişmiş panelde açıktır). Her vuruşun ilk ~100ms bölümü analiz edilerek (bas/orta/tiz bant enerjileri, spektral merkez, ZCR, decay süresi) önce kurallarla, belirsiz vuruşlar ise K-Means ile `Kick`, `Snare`, `Clap`, `Closed Hat`, `Open Hat`, `Tom`, `Crash`, `Ride` olarak sınıflandırılır.
- **General MIDI Kanal 10 & Davul Izgarası (Drum Grid):** Düzenlenebilir ve kaydedilebilir GM Kanal 10 haritası (`drum_map.json`) ve tüm satırı tek tıkla başka bir davul türüne taşıma özelliği içerir.

### Aşama 5: Prodüksiyon Rehberi (Production Guide)
- **Solo Nota Analizi:** Her Synth kümesi için diğer kümelerle çakışmayan **solo notalar** bulunur, en yüksek güvenli 3–5 tanesi analiz edilerek medyan değerler raporlanır.
- **Özel Nota Analizi:** Piano Roll'da herhangi bir notayı seçip **"🔍 Bu Notayı Analiz Et"** butonuna basarak otomatik seçimi geçersiz kılabilirsiniz.
- **Başlangıç Dostu Açıklamalar & FL Studio Eklenti Önerileri:** Dalga şekli (`Saw/Square/Triangle/Sine`), Low-Pass Cutoff ve hareket yönü, ADSR zarfı, Unison/Detune, Vibrato, Kick Pitch Sweep, Snare Gövde/Gürültü oranı ve FL Studio yerleşik eklenti önerileri (`3x Osc`, `Sytrus`, `Harmless`, `BassDrum`, `FPC`) adım adım kontrol listesiyle sunulur.

---

## Kurulum ve Çalıştırma

```powershell
pip install -r requirements.txt
python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

Tarayıcınızda açın: **http://127.0.0.1:8000**

---

## FL Studio ile Test Çifti Oluşturma ve `evaluate.py` Kullanımı (Aşama 2)

Kendi yazdığınız bir MIDI ile transkripsiyon doğruluğunu (`Precision`, `Recall`, `F1`) ölçmek ve en iyi eşik değerlerini bulmak için:

1. **FL Studio'da Test Çifti Hazırlama:**
   - FL Studio'da bir synth veya piyano kanalında (ör. *3x Osc* veya *FL Keys*) bir melodi/akor dizisi yazın.
   - **MIDI'yi Dışa Aktarın:** Piano Roll menüsünden `File -> Export as MIDI file...` seçeneğiyle `referans.mid` olarak kaydedin.
   - **Sesi Dışa Aktarın:** Aynı paterni `File -> Export -> Wave file...` seçeneğiyle `referans.wav` olarak dışa aktarın (Reverb/Delay kapalıyken en net ölçümü verir).
2. **Değerlendirme ve Grid-Search Betiğini Çalıştırma:**
   ```powershell
   python evaluate.py --audio referans.wav --midi referans.mid
   ```
   Betik `mir_eval` kullanarak `Clean`, `Balanced` ve `Sensitive` profillerinin F1 skorlarını hesaplar ve en yüksek F1 skorunu veren `onset_threshold`, `frame_threshold` ve `minimum_note_length` değerlerini bulup ekrana yazdırır.
