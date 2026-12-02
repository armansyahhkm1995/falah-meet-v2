# SOP GIT


1. **Branch Naming**

   
   1. master atau main: *branch* utama yang digunakan ketika aplikasi sudah dirilis ke dalam *environment production.*

      ```bash
      git checkout -b master
      ```
   2.  staging: *branch* yang digunakan untuk melakukan pengujian aplikasi secara internal.

      ```bash
      git checkout -b stagging
      ```
   3. develop: *branch* aktif yang menggabungkan semua fitur pada *branch feature* setelah integrasi.

      ```bash
      git checkout -b develop
      ```
   4. hotfix: *branch* yang bersifat *quick fix* untuk melakukan perbaikan yang ditemukan pada environment production dan dibutuhkan perbaikan secara cepat tanpa melalui pengujian oleh SQA terlebih dahulu.

      ```bash
      git checkout -b hotfix/session-schedule
      ```
   5. feat: *branch* yang berisi suatu fitur spesifik yang akan ditambahkan pada *branch* develop sehingga dapat menghasilkan sebuah fitur baru.

      ```bash
      git checkout -b feat/schedule-services
      ```
   6. \
2. **Commit Message**

   
   1. feat: penambahan suatu fitur yang telah dibuat.

      ```bash
      git commit -m "FEAT: Add session manager"
      ```
   2. fix: perbaikan dari hasil temuan *bugs* pada fitur spesifik.

      ```bash
      git commit -m "FIX: Session not published"
      ```
   3. refactor: perubahan *script* yang tidak mengubah *output* aplikasi.

      ```bash
      git commit -m "REFACTOR: Remove Unused variable"
      ```
   4. test: penambahan atau perubahan *script testing.*

      ```bash
      git commit -m "TEST: unit test for session Manager"
      ```
   5. chore: perubahan yang tidak berkaitan dengan *script* aplikasi seperti perubahan pada *dependency* aplikasi.

      ```bash
      git commit -m "CHORE: remove resharp package from package.json"
      ```
   6. docs: perubahan yang berkaitan dengan dokumentasi aplikasi.

      ```bash
      git commit -m "Docs : add ReadMe file"
      ```
   7. merge:  menggabungkan satu dengan yang lainnya

   ```bash
   git commit -m "MERGE: branch feat/a to develop"
   ```
3. \

\

