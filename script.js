document.addEventListener('DOMContentLoaded', function() {

    // =================================================================
    // --- BAGIAN 1: SELEKSI ELEMEN ---
    // =================================================================

    const formTugas = document.getElementById('form-tugas');
    const inputTugas = document.getElementById('input-tugas');
    const daftarTugas = document.getElementById('daftar-tugas');
    const tampilanTimer = document.getElementById('tampilan-timer');
    const tombolMulai = document.getElementById('tombol-mulai');
    const tombolPause = document.getElementById('tombol-pause');
    const tombolReset = document.getElementById('tombol-reset');
    const tombolStatistik = document.getElementById('tombol-statistik');
    const modalStatistikElement = document.getElementById('modal-statistik');
    const modalStatistik = new bootstrap.Modal(modalStatistikElement);
    const tombolResetStatistik = document.getElementById('tombol-reset-statistik');
    const ctx = document.getElementById('chart-statistik').getContext('2d');
    
    // BARU: Seleksi elemen untuk saklar tema
    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;
    
    let myChart;
    let notifSuara; 

    // =================================================================
    // --- BAGIAN 2: STATE & LOGIKA TIMER ---
    // =================================================================
    
    // --- (Semua fungsi timer lamamu di sini, SAMA SEPERTI SEBELUMNYA) ---
    let modeSekarang = 'fokus';
    let waktuDefaultFokus = 25 * 60; 
    let waktuDefaultIstirahat = 5 * 60;
    let waktuSisa = waktuDefaultFokus;
    let isTimerRunning = false;
    let intervalTimer;

    tombolMulai.addEventListener('click', mulaiTimer);
    tombolPause.addEventListener('click', pauseTimer);
    tombolReset.addEventListener('click', resetTimer);

    function mulaiTimer() {
        if (isTimerRunning) return; 
        isTimerRunning = true;
        if (!notifSuara) { 
            notifSuara = new Audio('notif.mp3.mp3'); 
            let playPromise = notifSuara.play();
            if (playPromise !== undefined) {
                playPromise.then(_ => {
                    notifSuara.pause();
                }).catch(error => {
                    console.log("Izin audio gagal, tapi tidak apa-apa.");
                });
            }
        }
        intervalTimer = setInterval(updateTimer, 1000); 
    }

    function pauseTimer() {
        isTimerRunning = false;
        clearInterval(intervalTimer);
    }

    function resetTimer() {
        pauseTimer();
        if (modeSekarang === 'fokus') {
            waktuSisa = waktuDefaultFokus;
        } else {
            waktuSisa = waktuDefaultIstirahat;
        }
        updateTampilan();
    }

    function updateTimer() {
        waktuSisa--;
        updateTampilan();
        if (waktuSisa < 0) {
            pauseTimer(); 
            if (notifSuara) {
                notifSuara.play(); 
            }
            if (modeSekarang === 'fokus') {
                modeSekarang = 'istirahat';
                waktuSisa = waktuDefaultIstirahat;
                let sesiSelesai = parseInt(localStorage.getItem('sesiSelesai') || 0);
                sesiSelesai++;
                localStorage.setItem('sesiSelesai', sesiSelesai);
            } else {
                modeSekarang = 'fokus';
                waktuSisa = waktuDefaultFokus;
            }
            updateTampilan();
        }
    }

    function updateTampilan() {
        const menit = Math.floor(waktuSisa / 60);
        const detik = waktuSisa % 60;
        const detikTerformat = detik < 10 ? '0' + detik : detik;
        tampilanTimer.textContent = `${menit}:${detikTerformat}`;
        document.title = `${menit}:${detikTerformat} - Fokus-M`;

        if (modeSekarang === 'fokus') {
            tampilanTimer.classList.remove('mode-istirahat');
            tampilanTimer.classList.add('mode-fokus');
        } else {
            tampilanTimer.classList.remove('mode-fokus');
            tampilanTimer.classList.add('mode-istirahat');
        }
    }

    // =================================================================
    // --- BAGIAN 3: LOGIKA TO-DO LIST ---
    // =================================================================
    
    // --- (Semua fungsi to-do list lamamu di sini, SAMA SEPERTI SEBELUMNYA) ---
    formTugas.addEventListener('submit', function(event) {
        event.preventDefault(); 
        const teksTugas = inputTugas.value.trim();
        if (teksTugas !== '') {
            buatElemenTugas(teksTugas, false);
            inputTugas.value = '';
            inputTugas.focus();
            simpanTugas();
        }
    });

    function buatElemenTugas(teks, isSelesai) {
        const li = document.createElement('li');
        li.className = 'list-group-item d-flex justify-content-between align-items-center'; 
        const spanTeks = document.createElement('span');
        spanTeks.textContent = teks; 
        if (isSelesai) {
            spanTeks.classList.add('tugas-selesai');
        }
        const divTombol = document.createElement('div');
        const tombolSelesai = document.createElement('button');
        tombolSelesai.className = 'btn btn-outline-success btn-sm me-2 tombol-selesai';
        tombolSelesai.textContent = 'Selesai';
        const tombolHapus = document.createElement('button');
        tombolHapus.className = 'btn btn-outline-danger btn-sm tombol-hapus';
        tombolHapus.textContent = 'Hapus';
        divTombol.appendChild(tombolSelesai);
        divTombol.appendChild(tombolHapus);
        li.appendChild(spanTeks);
        li.appendChild(divTombol);
        daftarTugas.appendChild(li);
    }

    daftarTugas.addEventListener('click', function(event) {
        if (event.target.classList.contains('tombol-hapus')) {
            event.target.closest('li').remove();
            simpanTugas();
        }
        if (event.target.classList.contains('tombol-selesai')) { 
            event.target.closest('li').querySelector('span').classList.toggle('tugas-selesai');
            simpanTugas();
        }
    });

    function simpanTugas() {
        const semuaLi = document.querySelectorAll('#daftar-tugas li');
        const tugas = [];
        semuaLi.forEach(li => {
            const spanTeks = li.querySelector('span');
            tugas.push({ 
                text: spanTeks.textContent, 
                selesai: spanTeks.classList.contains('tugas-selesai') 
            });
        });
        localStorage.setItem('tugas', JSON.stringify(tugas));
    }

    function muatTugas() {
        const tugasTersimpan = localStorage.getItem('tugas');
        if (tugasTersimpan) {
            const tugas = JSON.parse(tugasTersimpan);
            tugas.forEach(tugasObj => {
                buatElemenTugas(tugasObj.text, tugasObj.selesai);
            });
        }
    }

    // =================================================================
    // --- BAGIAN 4: LOGIKA STATISTIK & CHART ---
    // =================================================================

    // --- (Semua fungsi statistik lamamu di sini, SAMA SEPERTI SEBELUMNYA) ---
    tombolStatistik.addEventListener('click', function() {
        const sesiSelesai = parseInt(localStorage.getItem('sesiSelesai') || 0);
        if (myChart) {
            myChart.destroy();
        }
        myChart = new Chart(ctx, {
            type: 'bar', 
            data: {
                labels: ['Sesi Selesai'],
                datasets: [{
                    label: 'Total Sesi Pomodoro Selesai',
                    data: [sesiSelesai], 
                    backgroundColor: ['#50E3C2'],
                    borderColor: ['#3DCAB0'],
                    borderWidth: 1
                }]
            },
            options: {
                scales: { y: { beginAtZero: true, ticks: { stepSize: 1 }}},
                plugins: { legend: { display: false }}
            }
        });
        modalStatistik.show();
    });
    
    tombolResetStatistik.addEventListener('click', function() {
        localStorage.setItem('sesiSelesai', 0);
        modalStatistik.hide();
        alert('Statistik telah di-reset ke 0.');
    });

    // =================================================================
    // --- BAGIAN 5: LOGIKA SAKLAR TEMA (BARU) ---
    // =================================================================
    
    // 1. Fungsi untuk menerapkan tema
    function applyTheme(theme) {
        if (theme === 'dark') {
            body.classList.add('dark-mode');
            themeToggle.checked = true;
            // Ganti tombol statistik jadi outline-light
            tombolStatistik.classList.remove('btn-outline-primary');
            tombolStatistik.classList.add('btn-outline-light');
        } else {
            body.classList.remove('dark-mode');
            themeToggle.checked = false;
            // Ganti tombol statistik jadi outline-primary
            tombolStatistik.classList.remove('btn-outline-light');
            tombolStatistik.classList.add('btn-outline-primary');
        }
    }

    // 2. Event listener untuk saklar
    themeToggle.addEventListener('change', function() {
        if (this.checked) {
            localStorage.setItem('theme', 'dark');
            applyTheme('dark');
        } else {
            localStorage.setItem('theme', 'light');
            applyTheme('light');
        }
    });

    // 3. Cek tema yang tersimpan saat memuat halaman
    function inisialisasiTema() {
        const savedTheme = localStorage.getItem('theme');
        const userPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

        if (savedTheme) {
            applyTheme(savedTheme);
        } else if (userPrefersDark) {
            applyTheme('dark');
        } else {
            applyTheme('light');
        }
    }

    // =================================================================
    // --- BAGIAN 6: INISIALISASI AWAL ---
    // =================================================================
    
    updateTampilan(); 
    muatTugas(); 
    inisialisasiTema(); // Jalankan fungsi tema baru

}); // Akhir dari 'DOMContentLoaded'