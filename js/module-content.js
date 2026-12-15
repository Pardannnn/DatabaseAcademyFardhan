/* ==========================================================
   Lumbung — module-content.js
   Lesson content for the eight modules (Bahasa Indonesia;
   technical terms stay in English). Data only: rendering lives
   in materials.js. Loaded on materials.html, and on demand by
   the site search so queries can match lesson text.

   Markup hooks used inside the strings below (styled in
   components.css): .table-scroll .data-table .is-hl .badge
   .badge-fk .table-caption .tool-cols .callout .flow .box
   .accent .arrow .erd-svg .code-block[data-sql] .btn
   ========================================================== */
(function () {
  'use strict';
  const CONTENT = {
    1: {
      lead: 'Sebelum belajar struktur tabel atau SQL, kita mulai dari pertanyaan paling dasar: apa itu data, dan mengapa kita membutuhkan database?',
      objectives: ['Membedakan data dan informasi.', 'Menjelaskan pengertian dan manfaat database.', 'Mengenali contoh penggunaan database dalam kehidupan sehari-hari.'],
      body: `
<h2>Data dan informasi</h2>
<p><strong>Data</strong> adalah fakta mentah yang belum punya makna utuh, misalnya <code>Andi</code>, <code>X RPL</code>, atau <code>85</code>. Ketika data diolah dan diberi konteks, ia menjadi <strong>informasi</strong>: “Rata-rata nilai ujian Basis Data kelas X RPL adalah 85.” Database membantu kita menyimpan data dengan rapi supaya mudah diolah menjadi informasi.</p>
<h2>Apa itu database?</h2>
<p><strong>Database</strong> adalah kumpulan data yang saling berkaitan, disimpan secara terorganisir, sehingga mudah diakses, diperbarui, dan dikelola. Kata kuncinya ada pada <em>terorganisir</em>: data tidak ditumpuk begitu saja, tetapi disusun menurut struktur tertentu.</p>
<h2>Mengapa tidak cukup dengan file terpisah?</h2>
<p>Bayangkan sekolah menyimpan data siswa di satu file, data nilai di file lain, dan data kelas di file ketiga. Cepat atau lambat muncul masalah: nama siswa ditulis berbeda-beda, perubahan kelas lupa diperbarui di salah satu file, dan mencari satu data memakan waktu. Database mengatasi hal ini dengan menyimpan data terstruktur di satu tempat yang konsisten.</p>
<ul>
<li><strong>Redundansi berkurang</strong>: data yang sama tidak perlu ditulis berulang.</li>
<li><strong>Konsistensi terjaga</strong>: ubah di satu tempat, hasilnya berlaku di mana-mana.</li>
<li><strong>Pencarian cepat</strong>: data dapat dicari dengan kondisi tertentu.</li>
<li><strong>Keamanan dan multi-user</strong>: akses dapat dibatasi dan banyak pengguna dapat bekerja bersamaan.</li>
</ul>`,
      example: '<p>Sebuah toko online memakai database untuk menyimpan data produk, pelanggan, dan pesanan. Saat pelanggan mencari “sepatu hitam”, aplikasi mengambil produk yang cocok dari database. Saat pelanggan memesan, pesanan baru disimpan, dan stok produk diperbarui. Contoh lain: sekolah (data siswa dan nilai), bank (rekening dan transaksi), serta media sosial (akun dan unggahan).</p>',
      visual: { html: `<div class="table-scroll"><table class="data-table"><thead><tr><th>Aspek</th><th>File terpisah</th><th>Database</th></tr></thead><tbody>
<tr><td>Data ganda</td><td>Sering terjadi</td><td>Diminimalkan</td></tr>
<tr><td>Konsistensi</td><td>Mudah berbeda antar file</td><td>Dijaga oleh struktur dan aturan</td></tr>
<tr><td>Pencarian</td><td>Manual, lambat</td><td>Cepat dengan kondisi tertentu</td></tr>
<tr><td>Banyak pengguna</td><td>Rawan bentrok</td><td>Dikelola oleh sistem</td></tr></tbody></table></div>`, caption: 'Perbandingan menyimpan data di file terpisah dan di database.' },
      quiz: { q: 'Manakah yang merupakan informasi, bukan sekadar data mentah?', options: ['Andi', '85', 'Rata-rata nilai kelas X RPL adalah 85'], answer: 2, explain: 'Data diberi konteks dan makna sehingga menjadi informasi. Hanya pilihan ketiga yang menjelaskan sesuatu secara utuh.' }
    },
    2: {
      lead: 'Database hanyalah kumpulan data. Yang bekerja mengelolanya setiap hari adalah DBMS. Modul ini menjelaskan perbedaan keduanya.',
      objectives: ['Menjelaskan pengertian DBMS.', 'Membedakan database, DBMS, dan aplikasi.', 'Menyebutkan fungsi utama DBMS dan contoh produknya.'],
      body: `
<h2>Apa itu DBMS?</h2>
<p><strong>DBMS (Database Management System)</strong> adalah perangkat lunak yang dipakai untuk membuat, menyimpan, mengambil, mengubah, dan mengamankan database. Contoh DBMS populer: <strong>MySQL</strong>, <strong>PostgreSQL</strong>, <strong>SQLite</strong>, <strong>Microsoft SQL Server</strong>, dan <strong>Oracle Database</strong>.</p>
<h2>Database, DBMS, dan aplikasi</h2>
<p>Ketiganya sering tertukar. Gunakan analogi perpustakaan: <strong>database</strong> adalah koleksi bukunya, <strong>DBMS</strong> adalah pustakawan beserta sistem katalognya, dan <strong>aplikasi</strong> (misalnya website sekolah) adalah pengunjung yang meminta buku. Aplikasi tidak membuka file data secara langsung; ia selalu “meminta” lewat DBMS.</p>
<h2>Fungsi utama DBMS</h2>
<ul>
<li><strong>Definisi data</strong>: membuat dan mengubah struktur tabel.</li>
<li><strong>Manipulasi data</strong>: menambah, membaca, mengubah, dan menghapus data.</li>
<li><strong>Keamanan</strong>: mengatur siapa boleh melihat atau mengubah data.</li>
<li><strong>Integritas</strong>: menolak data yang melanggar aturan, misalnya Primary Key ganda.</li>
<li><strong>Concurrency</strong>: melayani banyak pengguna secara bersamaan tanpa merusak data.</li>
<li><strong>Backup dan recovery</strong>: menyalin dan memulihkan data saat terjadi masalah.</li>
</ul>
<div class="callout"><strong>Catatan:</strong> sebagian besar DBMS yang dipelajari pemula adalah <em>relational DBMS</em> (RDBMS), yaitu menyimpan data dalam tabel yang saling berhubungan. Itulah fokus seluruh modul di sini. Ada juga jenis lain seperti NoSQL, tetapi tidak dibahas di sini.</div>`,
      example: '<p>Saat siswa membuka halaman “Nilai Saya” di website sekolah, aplikasi mengirim permintaan ke DBMS (misalnya MySQL). DBMS memeriksa hak akses, mengambil data nilai dari database, lalu mengembalikannya ke aplikasi untuk ditampilkan.</p>',
      visual: { html: `<div class="flow" role="img" aria-label="Alur: Pengguna ke Aplikasi ke DBMS ke Database"><span class="box">Pengguna</span><span class="arrow">→</span><span class="box">Aplikasi / Website</span><span class="arrow">→</span><span class="box accent">DBMS</span><span class="arrow">→</span><span class="box">Database</span></div>`, caption: 'Aplikasi berkomunikasi dengan database melalui DBMS.' },
      quiz: { q: 'Apa fungsi utama DBMS?', options: ['Mendesain tampilan website', 'Mengelola database dan mengontrol akses ke data', 'Menghubungkan komputer ke internet'], answer: 1, explain: 'DBMS adalah perangkat lunak pengelola database: membuat, mengubah, mengamankan, dan melayani permintaan data.' }
    },
    3: {
      lead: 'Pada database relasional, data disimpan dalam tabel. Memahami istilah tabel, field, dan record adalah syarat sebelum belajar key dan SQL.',
      objectives: ['Menjelaskan struktur tabel.', 'Membedakan field dan record.', 'Mengenal tipe data dan aturan dasar penyusunan tabel.'],
      body: `
<h2>Tabel</h2>
<p><strong>Tabel</strong> menyimpan data tentang satu jenis hal (disebut entitas), misalnya tabel <code>students</code> untuk siswa dan <code>classes</code> untuk kelas. Tabel tersusun dari kolom dan baris.</p>
<h2>Field dan record</h2>
<ul>
<li><strong>Field</strong> (kolom/atribut) adalah satu jenis data, misalnya <code>name</code> atau <code>class</code>. Setiap field punya nama dan tipe data.</li>
<li><strong>Record</strong> (baris/tuple) adalah satu data lengkap, misalnya seluruh informasi tentang siswa bernama Andi.</li>
<li><strong>Value</strong> (nilai) adalah isi satu sel, hasil pertemuan field dan record, misalnya <code>X RPL</code>.</li>
</ul>
<h2>Tipe data</h2>
<p>Setiap field menyimpan jenis data tertentu agar data konsisten. Tipe yang umum: <code>INT</code> untuk bilangan bulat, <code>VARCHAR(n)</code> untuk teks sampai n karakter, <code>DATE</code> untuk tanggal, <code>BOOLEAN</code> untuk benar/salah, dan <code>DECIMAL</code> untuk bilangan desimal. Nama tipe dapat sedikit berbeda antar DBMS.</p>
<h2>Aturan dasar tabel</h2>
<ul>
<li>Setiap field di satu tabel punya nama yang unik.</li>
<li>Setiap sel berisi <strong>satu nilai</strong> saja (bukan daftar yang digabung dalam satu sel).</li>
<li>Urutan record tidak bermakna. Jika butuh urutan tertentu, gunakan <code>ORDER BY</code> saat menampilkan data.</li>
<li>Setiap record harus dapat dibedakan dari record lain, ini yang dibahas di modul berikutnya.</li>
</ul>`,
      example: '<p>Tabel <code>students</code> di bawah memiliki 4 field dan 3 record. Jika sekolah menerima siswa baru, kita menambahkan <em>record</em> baru. Jika sekolah ingin menyimpan nomor telepon, kita menambahkan <em>field</em> baru.</p>',
      visual: { html: `<div class="table-scroll"><table class="data-table"><thead><tr><th>id</th><th>name</th><th>class</th><th>age</th></tr></thead><tbody>
<tr><td>1</td><td>Andi</td><td>X RPL</td><td>16</td></tr>
<tr class="is-hl"><td>2</td><td>Budi</td><td>X TKJ</td><td>16</td></tr>
<tr><td>3</td><td>Citra</td><td>X RPL</td><td>15</td></tr></tbody></table></div>`, caption: 'Header (id, name, class, age) adalah field. Baris yang disorot (2, Budi, X TKJ, 16) adalah satu record.' },
      quiz: { q: 'Satu baris berisi “2, Budi, X TKJ, 16” pada tabel students disebut…', options: ['Field', 'Record', 'Tipe data'], answer: 1, explain: 'Baris yang berisi data lengkap satu siswa disebut record. Kolom seperti name atau class disebut field.' }
    },
    4: {
      lead: 'Agar data dapat dibedakan dan tabel dapat saling terhubung, database memakai dua jenis key: Primary Key dan Foreign Key.',
      objectives: ['Menjelaskan fungsi dan aturan Primary Key.', 'Menjelaskan fungsi Foreign Key dan referential integrity.', 'Mengenali PK dan FK pada dua tabel yang berhubungan.'],
      body: `
<h2>Primary Key</h2>
<p><strong>Primary Key (PK)</strong> adalah field (atau gabungan field) yang mengidentifikasi setiap record secara unik. Aturannya:</p>
<ul>
<li>Nilainya <strong>unik</strong>: tidak boleh ada dua record dengan PK yang sama.</li>
<li>Nilainya <strong>tidak boleh NULL</strong> (kosong).</li>
<li>Sebaiknya <strong>stabil</strong>: tidak sering berubah.</li>
<li>Satu tabel hanya punya <strong>satu</strong> Primary Key (boleh terdiri dari beberapa field, disebut composite key).</li>
</ul>
<p>Mengapa <code>name</code> bukan PK yang baik? Karena dua siswa bisa bernama sama. Field seperti <code>id</code> atau NIS lebih aman karena dijamin unik.</p>
<h2>Foreign Key</h2>
<p><strong>Foreign Key (FK)</strong> adalah field di satu tabel yang berisi nilai Primary Key dari tabel lain. Dengan FK, dua tabel dapat dihubungkan tanpa menyalin seluruh datanya. Aturan penting:</p>
<ul>
<li>Nilai FK harus cocok dengan PK yang ada di tabel yang dirujuk (atau <code>NULL</code> jika field mengizinkan). Aturan ini disebut <strong>referential integrity</strong>.</li>
<li>Nilai FK <strong>boleh berulang</strong>: banyak siswa boleh berada di kelas yang sama.</li>
</ul>
<div class="callout"><strong>Istilah tambahan:</strong> <em>candidate key</em> adalah field yang memenuhi syarat untuk menjadi PK (unik dan tidak kosong). Dari semua candidate key, satu dipilih menjadi Primary Key.</div>`,
      example: '<p>Tabel <code>students</code> menyimpan <code>class_id</code> sebagai FK. Siswa Andi punya <code>class_id = 1</code>, artinya ia berada di kelas yang <code>class_id</code>-nya 1 di tabel <code>classes</code>. Jika nama kelas berubah, cukup ubah satu record di tabel <code>classes</code>. Semua siswa otomatis mengikuti.</p>',
      visual: { html: `<div class="tool-cols"><div><p class="table-caption">classes</p><div class="table-scroll"><table class="data-table"><thead><tr><th>class_id <span class="badge">PK</span></th><th>class_name</th></tr></thead><tbody><tr><td>1</td><td>X RPL</td></tr><tr><td>2</td><td>X TKJ</td></tr></tbody></table></div></div>
<div><p class="table-caption">students</p><div class="table-scroll"><table class="data-table"><thead><tr><th>student_id <span class="badge">PK</span></th><th>name</th><th>class_id <span class="badge badge-fk">FK</span></th></tr></thead><tbody><tr><td>101</td><td>Andi</td><td>1</td></tr><tr><td>102</td><td>Budi</td><td>2</td></tr><tr><td>103</td><td>Citra</td><td>1</td></tr></tbody></table></div></div></div>`, caption: 'students.class_id (FK) merujuk ke classes.class_id (PK).' },
      quiz: { q: 'Apa fungsi utama Foreign Key?', options: ['Menandai record yang paling penting', 'Menghubungkan record satu tabel dengan record tabel lain', 'Mengurutkan data secara otomatis'], answer: 1, explain: 'Foreign Key menyimpan nilai Primary Key tabel lain sehingga kedua tabel terhubung.' }
    },
    5: {
      lead: 'Data di dunia nyata saling berhubungan. Database memodelkan hubungan itu dengan tiga jenis relasi.',
      objectives: ['Membedakan relasi One-to-One, One-to-Many, dan Many-to-Many.', 'Menentukan letak Foreign Key pada setiap relasi.', 'Menjelaskan fungsi tabel penghubung (junction table).'],
      body: `
<h2>One-to-One (1:1)</h2>
<p>Satu record di tabel A berpasangan dengan <strong>paling banyak satu</strong> record di tabel B, dan sebaliknya. Contoh: satu siswa memiliki satu kartu pelajar. Implementasinya: letakkan FK di salah satu tabel (misalnya <code>student_cards.student_id</code>) lalu beri aturan <code>UNIQUE</code> agar tidak ada nilai kembar.</p>
<h2>One-to-Many (1:N)</h2>
<p>Satu record di tabel A berhubungan dengan <strong>banyak</strong> record di tabel B, tetapi setiap record B hanya berhubungan dengan satu record A. Contoh: satu kelas memiliki banyak siswa. Ini relasi yang paling umum. FK diletakkan di sisi <strong>“many”</strong>, yaitu <code>students.class_id</code>.</p>
<h2>Many-to-Many (M:N)</h2>
<p>Banyak record A berhubungan dengan banyak record B. Contoh: seorang siswa mengambil banyak mata pelajaran, dan satu mata pelajaran diikuti banyak siswa. Database relasional tidak bisa menyimpannya langsung dengan satu FK. Solusinya adalah <strong>tabel penghubung</strong> (misalnya <code>enrollments</code>) yang berisi <code>student_id</code> dan <code>course_id</code>. Pasangan keduanya menjadi composite Primary Key, dan masing-masing juga menjadi FK. Dengan begitu, relasi M:N terurai menjadi dua relasi 1:N.</p>
<div class="callout"><strong>Tips:</strong> untuk menentukan jenis relasi, ajukan dua pertanyaan dari kedua arah: “Satu A bisa punya berapa B?” dan “Satu B bisa dimiliki berapa A?”.</div>`,
      example: '<p>Sistem sekolah: <code>classes → students</code> adalah 1:N; <code>students → student_cards</code> adalah 1:1; <code>students ↔ courses</code> adalah M:N melalui <code>enrollments</code>. Coba lihat diagramnya di Relationship Visualizer di halaman Coba Langsung.</p>',
      visual: { html: `<div class="table-scroll"><table class="data-table"><thead><tr><th>Relasi</th><th>Contoh</th><th>Letak FK</th><th>Notasi</th></tr></thead><tbody>
<tr><td>One-to-One</td><td>students ↔ student_cards</td><td>Salah satu tabel, dengan UNIQUE</td><td>1 : 1</td></tr>
<tr><td>One-to-Many</td><td>classes → students</td><td>Tabel di sisi “many”</td><td>1 : N</td></tr>
<tr><td>Many-to-Many</td><td>students ↔ courses</td><td>Tabel penghubung (dua FK)</td><td>M : N</td></tr></tbody></table></div>`, caption: 'Ringkasan tiga jenis relasi.' },
      quiz: { q: 'Satu kelas punya banyak siswa, dan setiap siswa hanya berada di satu kelas. Relasi apa ini?', options: ['One-to-One', 'One-to-Many', 'Many-to-Many'], answer: 1, explain: 'Satu record kelas terhubung ke banyak record siswa, sedangkan siswa hanya punya satu kelas. Itu One-to-Many.' }
    },
    6: {
      lead: 'Sebelum membuat tabel, perancang database menggambar rancangannya lebih dulu. Gambar itu disebut ERD.',
      objectives: ['Menjelaskan pengertian dan kegunaan ERD.', 'Mengenali entitas, atribut, relasi, dan kardinalitas.', 'Menyusun langkah sederhana membuat ERD.'],
      body: `
<h2>Apa itu ERD?</h2>
<p><strong>ERD (Entity Relationship Diagram)</strong> adalah diagram yang menggambarkan struktur database: data apa saja yang disimpan, atribut apa yang dimiliki, dan bagaimana datanya berhubungan. ERD membantu kita menemukan kesalahan rancangan sebelum satu tabel pun dibuat.</p>
<h2>Komponen ERD</h2>
<ul>
<li><strong>Entity</strong>: hal yang datanya disimpan, misalnya Students atau Classes. Nantinya menjadi tabel.</li>
<li><strong>Attribute</strong>: ciri dari entitas, misalnya name atau class_id. Nantinya menjadi field. Primary Key biasanya diberi tanda khusus (garis bawah atau label PK).</li>
<li><strong>Relationship</strong>: hubungan antar entitas, misalnya “Class memiliki Students”.</li>
<li><strong>Cardinality</strong>: jumlah keterhubungan, misalnya 1 dan N. Ada beberapa gaya notasi (Chen, crow’s foot), tetapi maknanya sama.</li>
</ul>
<h2>Langkah membuat ERD</h2>
<ol>
<li>Tentukan entitas utama dari kebutuhan sistem.</li>
<li>Tentukan atribut setiap entitas, lalu pilih Primary Key.</li>
<li>Tentukan relasi antar entitas.</li>
<li>Tentukan kardinalitas setiap relasi (1:1, 1:N, atau M:N).</li>
<li>Ubah menjadi tabel: entitas jadi tabel, relasi 1:N jadi FK, relasi M:N jadi tabel penghubung.</li>
</ol>`,
      example: '<p>Perpustakaan sekolah: entitas <code>Members</code> (anggota), <code>Books</code> (buku), dan <code>Loans</code> (peminjaman). Satu anggota dapat meminjam banyak buku dan satu buku dapat dipinjam banyak anggota pada waktu berbeda, sehingga <code>Loans</code> berperan sebagai tabel penghubung dengan atribut tambahan seperti tanggal pinjam.</p>',
      visual: { html: `<svg class="erd-svg" viewBox="0 0 660 190" role="img" aria-label="ERD: Classes berelasi 1 ke N dengan Students, Students berelasi M ke N dengan Courses">
<g><rect class="ent" x="10" y="30" width="160" height="110" rx="8"/><path class="ent-h" d="M10 38a8 8 0 0 1 8-8h144a8 8 0 0 1 8 8v14H10z"/><text class="h" x="90" y="46" text-anchor="middle">CLASSES</text><text x="24" y="78">class_id (PK)</text><text x="24" y="100">class_name</text><text x="24" y="122">homeroom</text></g>
<g><rect class="ent" x="250" y="30" width="160" height="110" rx="8"/><path class="ent-h" d="M250 38a8 8 0 0 1 8-8h144a8 8 0 0 1 8 8v14H250z"/><text class="h" x="330" y="46" text-anchor="middle">STUDENTS</text><text x="264" y="78">student_id (PK)</text><text x="264" y="100">name</text><text x="264" y="122">class_id (FK)</text></g>
<g><rect class="ent" x="490" y="30" width="160" height="110" rx="8"/><path class="ent-h" d="M490 38a8 8 0 0 1 8-8h144a8 8 0 0 1 8 8v14H490z"/><text class="h" x="570" y="46" text-anchor="middle">COURSES</text><text x="504" y="78">course_id (PK)</text><text x="504" y="100">course_name</text></g>
<path class="rel" d="M170 85H250"/><text class="card-l" x="176" y="78">1</text><text class="card-l" x="234" y="78">N</text><text x="188" y="108">has</text>
<path class="rel" d="M410 85H490"/><text class="card-l" x="416" y="78">M</text><text class="card-l" x="474" y="78">N</text><text x="420" y="108">enrolls</text>
<text x="330" y="172" text-anchor="middle">M:N diurai dengan tabel penghubung enrollments</text></svg>`, caption: 'Contoh ERD sekolah dengan kardinalitas 1:N dan M:N.' },
      quiz: { q: 'Pada ERD, apa yang menunjukkan jumlah keterhubungan antar entitas?', options: ['Atribut', 'Kardinalitas', 'Tipe data'], answer: 1, explain: 'Kardinalitas (1:1, 1:N, M:N) menunjukkan berapa banyak record yang dapat saling terhubung.' }
    },
    7: {
      lead: 'Setelah struktur dipahami, kita butuh bahasa untuk “berbicara” dengan database. Bahasa itu adalah SQL.',
      objectives: ['Menjelaskan pengertian dan kategori perintah SQL.', 'Menulis aturan sintaks SQL dasar dengan benar.', 'Membaca struktur perintah CREATE TABLE dan SELECT.'],
      body: `
<h2>Apa itu SQL?</h2>
<p><strong>SQL (Structured Query Language)</strong> adalah bahasa standar untuk mengelola database relasional. Hampir semua RDBMS memahaminya, dengan sedikit perbedaan dialek antar produk.</p>
<h2>Kategori perintah SQL</h2>
<ul>
<li><strong>DDL</strong> (Data Definition Language): mengatur struktur, misalnya <code>CREATE</code>, <code>ALTER</code>, <code>DROP</code>.</li>
<li><strong>DML</strong> (Data Manipulation Language): mengelola isi data, yaitu <code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code>. Sebagian literatur memisahkan <code>SELECT</code> sebagai <strong>DQL</strong>, sebagian lain memasukkannya ke DML.</li>
<li><strong>DCL</strong>: mengatur hak akses, misalnya <code>GRANT</code> dan <code>REVOKE</code>.</li>
<li><strong>TCL</strong>: mengatur transaksi, misalnya <code>COMMIT</code> dan <code>ROLLBACK</code>.</li>
</ul>
<h2>Aturan sintaks dasar</h2>
<ul>
<li>Akhiri perintah dengan titik koma (<code>;</code>).</li>
<li>Kata kunci (<code>SELECT</code>, <code>FROM</code>, dst.) tidak membedakan huruf besar-kecil, tetapi kebiasaan yang baik adalah menulisnya dengan huruf besar.</li>
<li>Nilai teks diapit tanda kutip tunggal: <code>'Andi'</code>. Angka ditulis tanpa kutip.</li>
<li>Komentar satu baris diawali dua tanda strip dan spasi (<code>-- </code>).</li>
</ul>
<h2>Membuat tabel</h2>
<p>Perintah <code>CREATE TABLE</code> mendefinisikan nama tabel, field, tipe data, dan aturan seperti Primary Key.</p>
<pre class="code-block" data-sql>CREATE TABLE students (
  id INT PRIMARY KEY,        -- Primary Key
  name VARCHAR(50) NOT NULL, -- wajib diisi
  class VARCHAR(10),
  age INT
);</pre>
<h2>Struktur dasar SELECT</h2>
<pre class="code-block" data-sql>SELECT name, class     -- kolom yang ingin ditampilkan
FROM students          -- dari tabel mana
WHERE age &gt;= 16        -- (opsional) filter record
ORDER BY name ASC;     -- (opsional) urutan hasil</pre>
<p>Urutan penulisan klausa harus seperti di atas. Menulis <code>ORDER BY</code> sebelum <code>WHERE</code> akan menghasilkan error.</p>`,
      example: '<p>Admin sekolah ingin melihat nama dan kelas semua siswa berusia 16 tahun ke atas, diurutkan dari A ke Z. Query pada contoh <code>SELECT</code> di atas mengerjakannya dalam satu perintah, tanpa perlu membuka dan memilah data satu per satu.</p>',
      visual: { html: `<div class="table-scroll"><table class="data-table"><thead><tr><th>Kategori</th><th>Fungsi</th><th>Contoh perintah</th></tr></thead><tbody>
<tr><td>DDL</td><td>Struktur database</td><td>CREATE, ALTER, DROP</td></tr>
<tr><td>DML</td><td>Isi data</td><td>INSERT, UPDATE, DELETE (dan SELECT)</td></tr>
<tr><td>DCL</td><td>Hak akses</td><td>GRANT, REVOKE</td></tr>
<tr><td>TCL</td><td>Transaksi</td><td>COMMIT, ROLLBACK</td></tr></tbody></table></div>`, caption: 'Kategori perintah SQL. Di Lumbung, fokus kita pada DDL dasar dan DML.' },
      quiz: { q: 'Perintah SQL manakah yang dipakai untuk mengambil data dari tabel?', options: ['SELECT', 'CREATE', 'COMMIT'], answer: 0, explain: 'SELECT dipakai untuk membaca atau mengambil data dari satu atau beberapa tabel.' }
    },
    8: {
      lead: 'Empat operasi inilah yang paling sering dipakai: menambah, membaca, mengubah, dan menghapus data (sering disingkat CRUD).',
      objectives: ['Menulis perintah INSERT, SELECT, UPDATE, dan DELETE.', 'Memakai WHERE dan ORDER BY untuk memfilter dan mengurutkan data.', 'Menjelaskan risiko UPDATE atau DELETE tanpa WHERE.'],
      body: `
<h2>Empat operasi dasar (CRUD)</h2>
<p><strong>C</strong>reate = <code>INSERT</code>, <strong>R</strong>ead = <code>SELECT</code>, <strong>U</strong>pdate = <code>UPDATE</code>, <strong>D</strong>elete = <code>DELETE</code>.</p>
<h2>INSERT: menambah record</h2>
<pre class="code-block" data-sql>INSERT INTO students (name, class, age)
VALUES ('Fajar', 'X MM', 16);</pre>
<p>Urutan nilai harus sesuai urutan kolom. Pada tabel dengan id otomatis, kolom id boleh dihilangkan.</p>
<h2>SELECT: membaca record</h2>
<pre class="code-block" data-sql>SELECT * FROM students;                          -- semua kolom
SELECT name FROM students WHERE class = 'X RPL'; -- dengan filter
SELECT * FROM students ORDER BY age DESC;        -- urut dari terbesar</pre>
<p><code>WHERE</code> memfilter record dengan operator seperti <code>=</code>, <code>!=</code>, <code>&lt;</code>, <code>&gt;</code>, <code>LIKE</code>, serta penghubung <code>AND</code> dan <code>OR</code>. <code>ORDER BY</code> mengurutkan hasil: <code>ASC</code> (naik, bawaan) atau <code>DESC</code> (turun).</p>
<h2>UPDATE: mengubah record</h2>
<pre class="code-block" data-sql>UPDATE students
SET class = 'XI RPL'
WHERE id = 2;</pre>
<h2>DELETE: menghapus record</h2>
<pre class="code-block" data-sql>DELETE FROM students
WHERE id = 3;</pre>
<div class="callout"><strong>Hati-hati dengan WHERE.</strong> <code>UPDATE</code> atau <code>DELETE</code> tanpa <code>WHERE</code> memengaruhi <em>semua</em> record di tabel. Kebiasaan aman: jalankan dulu <code>SELECT</code> dengan <code>WHERE</code> yang sama untuk memastikan record yang terpilih sudah benar.</div>`,
      example: '<p>Siswa bernama Budi pindah ke kelas XI RPL. Admin tidak perlu menghapus dan menambah ulang datanya: cukup <code>UPDATE students SET class = \'XI RPL\' WHERE id = 2;</code>. Karena <code>id</code> adalah Primary Key, hanya satu record yang berubah.</p>',
      visual: { html: `<div class="table-scroll"><table class="data-table"><thead><tr><th>Operasi</th><th>Perintah</th><th>Tanpa WHERE</th></tr></thead><tbody>
<tr><td>Create</td><td>INSERT</td><td>Tidak berlaku (menambah record baru)</td></tr>
<tr><td>Read</td><td>SELECT</td><td>Menampilkan semua record</td></tr>
<tr><td>Update</td><td>UPDATE</td><td>Mengubah semua record</td></tr>
<tr><td>Delete</td><td>DELETE</td><td>Menghapus semua record</td></tr></tbody></table></div>
<p class="mt-md"><a class="btn btn-sm" href="playground.html#sql-simulator">Coba di SQL Query Simulator</a></p>`, caption: 'Perilaku empat operasi dasar jika WHERE tidak dipakai.' },
      quiz: { q: 'Apa yang terjadi jika DELETE FROM students; dijalankan tanpa WHERE?', options: ['Hanya record pertama yang dihapus', 'Semua record di tabel terhapus', 'Perintah ditolak otomatis'], answer: 1, explain: 'Tanpa WHERE, tidak ada batasan, sehingga seluruh record pada tabel ikut terhapus.' }
    }
  };

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.DB = root.DB || {};
  root.DB.CONTENT = CONTENT;
  if (typeof module !== 'undefined' && module.exports) module.exports = CONTENT;
})();
