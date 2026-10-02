/* ==========================================
   PIRATE GAUSS-JORDAN
========================================== */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        document
            .getElementById("btnBuat")
            .addEventListener(
                "click",
                buatMatriks
            );

        document
            .getElementById("btnHitung")
            .addEventListener(
                "click",
                hitungGaussJordan
            );

        document
            .getElementById("btnReset")
            .addEventListener(
                "click",
                resetKalkulator
            );

    }
);


/* ==========================================
   BUAT MATRIKS
========================================== */

function buatMatriks() {

    const baris =
        Number(
            document.getElementById("baris").value
        );

    const kolom =
        Number(
            document.getElementById("kolom").value
        );

    const matriks =
        document.getElementById("matriks");

    const hasil =
        document.getElementById("hasil");

    const pesan =
        document.getElementById("pesan");


    matriks.innerHTML = "";

    hasil.innerHTML = `
        <div class="kosong">
            Hasil akan muncul setelah perhitungan.
        </div>
    `;

    pesan.innerHTML = "";


    if (
        !Number.isInteger(baris) ||
        !Number.isInteger(kolom) ||
        baris < 1 ||
        kolom < 1 ||
        baris > 10 ||
        kolom > 10
    ) {

        pesan.innerHTML = `
            <span class="pesan-error">
                ⚠️ Jumlah baris dan kolom harus
                antara 1 sampai 10.
            </span>
        `;

        return;
    }


    for (let i = 0; i < baris; i++) {

        const barisMatriks =
            document.createElement("div");

        barisMatriks.className =
            "baris-matriks";


        for (let j = 0; j < kolom; j++) {

            const input =
                document.createElement("input");

            input.type = "number";

            input.step = "any";

            input.value = "0";

            input.className =
                "input-matriks";

            input.title =
                `Baris ${i + 1}, Kolom ${j + 1}`;


            barisMatriks.appendChild(input);
        }


        matriks.appendChild(
            barisMatriks
        );
    }


    pesan.innerHTML = `
        <span class="pesan-sukses">
            ⚓ Matriks berhasil dibuat!
            Silakan isi nilainya.
        </span>
    `;
}


/* ==========================================
   HITUNG GAUSS-JORDAN
========================================== */

function hitungGaussJordan() {

    const baris =
        Number(
            document.getElementById("baris").value
        );

    const kolom =
        Number(
            document.getElementById("kolom").value
        );

    const inputMatriks =
        document.querySelectorAll(
            "#matriks .input-matriks"
        );

    const hasil =
        document.getElementById("hasil");

    const pesan =
        document.getElementById("pesan");


    /* ======================================
       CEK MATRIKS
    ====================================== */

    if (
        inputMatriks.length !==
        baris * kolom
    ) {

        pesan.innerHTML = `
            <span class="pesan-error">
                ⚠️ Silakan klik
                "Buat Matriks" terlebih dahulu.
            </span>
        `;

        return;
    }


    /* ======================================
       CEK INPUT KOSONG
    ====================================== */

    for (let input of inputMatriks) {

        if (input.value === "") {

            pesan.innerHTML = `
                <span class="pesan-error">
                    ⚠️ Semua kotak matriks harus diisi.
                </span>
            `;

            return;
        }
    }


    /* ======================================
       AMBIL DATA MATRIKS
    ====================================== */

    let matriks = [];

    let index = 0;


    for (let i = 0; i < baris; i++) {

        let row = [];


        for (let j = 0; j < kolom; j++) {

            row.push(
                Number(
                    inputMatriks[index].value
                )
            );

            index++;
        }


        matriks.push(row);
    }


    /* ======================================
       HITUNG RREF
    ====================================== */

    const rref =
        hitungRREF(matriks);


    /* ======================================
       TENTUKAN PEMBATAS
       
       Jika bentuknya:
       
       [ A | I ]
       
       maka pembatas berada
       setelah kolom A.
    ====================================== */

    let kolomPembatas = -1;


    if (kolom === 2 * baris) {

        kolomPembatas = baris;

    }


    /* ======================================
       TAMPILKAN RREF
    ====================================== */

    let html = "";


    html += `
        <h3>
            🌊 Bentuk RREF
        </h3>
    `;


    html += buatTabel(
        rref,
        kolomPembatas
    );


    /* ======================================
       CEK INVERS
    ====================================== */

    if (kolom === 2 * baris) {

        const ukuran =
            baris;


        let kiri = [];

        let kanan = [];


        for (let i = 0; i < baris; i++) {

            kiri.push(
                rref[i].slice(
                    0,
                    ukuran
                )
            );


            kanan.push(
                rref[i].slice(
                    ukuran
                )
            );

        }


        const adalahIdentitas =
            cekIdentitas(kiri);


        if (adalahIdentitas) {

            html += `
                <h3>
                    🏴‍☠️ Matriks Invers
                </h3>

                <div class="info-invers">

                    <strong>
                        ⚓ A⁻¹ = Matriks Invers
                    </strong>

                    <br>

                    Bagian kanan dari hasil
                    Gauss-Jordan merupakan
                    matriks invers.

                </div>
            `;


            html += buatTabel(
                kanan
            );


        } else {

            html += `
                <h3>
                    ❌ Matriks Invers
                </h3>

                <div class="info-invers">

                    <strong>
                        Matriks tidak memiliki invers.
                    </strong>

                    <br>

                    Bagian kiri tidak dapat
                    menjadi matriks identitas.

                </div>
            `;

        }


    } else {

        html += `
            <div class="info-invers">

                <strong>
                    🗺️ Untuk mencari invers
                </strong>

                <br>

                Gunakan matriks augmented
                dengan bentuk:

                <br><br>

                <b>
                    [ A | I ]
                </b>

                <br><br>

                Contoh:

                <br>

                <b>
                    6 &nbsp; 3 &nbsp; | &nbsp; 1 &nbsp; 0
                    <br>
                    1 &nbsp; 5 &nbsp; | &nbsp; 0 &nbsp; 1
                </b>

            </div>
        `;

    }


    hasil.innerHTML =
        html;


    pesan.innerHTML = `
        <span class="pesan-sukses">
            ✓ Perhitungan berhasil!
            Kapal berhasil berlayar. ⚓
        </span>
    `;
}


/* ==========================================
   ALGORITMA RREF
========================================== */

function hitungRREF(matriks) {

    const hasil =
        matriks.map(
            row => [...row]
        );


    const baris =
        hasil.length;

    const kolom =
        hasil[0].length;

    const EPSILON =
        1e-10;


    let pivotBaris =
        0;


    for (
        let kolomPivot = 0;

        kolomPivot < kolom &&
        pivotBaris < baris;

        kolomPivot++
    ) {


        /* ==============================
           CARI PIVOT TERBESAR
        ============================== */

        let barisPivot =
            pivotBaris;


        for (
            let i = pivotBaris + 1;
            i < baris;
            i++
        ) {

            if (
                Math.abs(
                    hasil[i][kolomPivot]
                ) >
                Math.abs(
                    hasil[
                        barisPivot
                    ][kolomPivot]
                )
            ) {

                barisPivot =
                    i;

            }

        }


        /* ==============================
           TIDAK ADA PIVOT
        ============================== */

        if (
            Math.abs(
                hasil[
                    barisPivot
                ][kolomPivot]
            ) < EPSILON
        ) {

            continue;

        }


        /* ==============================
           TUKAR BARIS
        ============================== */

        if (
            barisPivot !== pivotBaris
        ) {

            [
                hasil[pivotBaris],
                hasil[barisPivot]
            ] = [

                hasil[barisPivot],
                hasil[pivotBaris]

            ];

        }


        /* ==============================
           PIVOT MENJADI 1
        ============================== */

        const pivot =
            hasil[
                pivotBaris
            ][kolomPivot];


        for (
            let j = 0;
            j < kolom;
            j++
        ) {

            hasil[
                pivotBaris
            ][j] /= pivot;

        }


        /* ==============================
           NOLKAN KOLOM PIVOT
        ============================== */

        for (
            let i = 0;
            i < baris;
            i++
        ) {

            if (
                i === pivotBaris
            ) {

                continue;

            }


            const faktor =
                hasil[i][kolomPivot];


            for (
                let j = 0;
                j < kolom;
                j++
            ) {

                hasil[i][j] -=
                    faktor *
                    hasil[
                        pivotBaris
                    ][j];

            }

        }


        pivotBaris++;

    }


    /* ======================================
       BERSIHKAN ANGKA SANGAT KECIL
    ====================================== */

    for (
        let i = 0;
        i < baris;
        i++
    ) {

        for (
            let j = 0;
            j < kolom;
            j++
        ) {

            if (
                Math.abs(
                    hasil[i][j]
                ) < EPSILON
            ) {

                hasil[i][j] = 0;

            }

        }

    }


    return hasil;
}


/* ==========================================
   CEK IDENTITAS
========================================== */

function cekIdentitas(matriks) {

    const EPSILON =
        1e-10;


    const n =
        matriks.length;


    for (
        let i = 0;
        i < n;
        i++
    ) {

        for (
            let j = 0;
            j < n;
            j++
        ) {

            const target =
                i === j
                    ? 1
                    : 0;


            if (
                Math.abs(
                    matriks[i][j] -
                    target
                ) > EPSILON
            ) {

                return false;

            }

        }

    }


    return true;
}


/* ==========================================
   BUAT TABEL HASIL
========================================== */

function buatTabel(
    matriks,
    kolomPembatas = -1
) {

    let html = `
        <table class="tabel-hasil">
    `;


    for (
        let i = 0;
        i < matriks.length;
        i++
    ) {

        html += "<tr>";


        for (
            let j = 0;
            j < matriks[i].length;
            j++
        ) {


            /*
               Tambahkan class pembatas
               tepat sebelum bagian kanan
            */

            const classPembatas =
                j === kolomPembatas
                    ? "pembatas-tengah"
                    : "";


            html += `
                <td class="${classPembatas}">
                    ${ubahKePecahan(
                        matriks[i][j]
                    )}
                </td>
            `;

        }


        html += "</tr>";

    }


    html += "</table>";


    return html;
}


/* ==========================================
   DESIMAL → PECAHAN
========================================== */

function ubahKePecahan(nilai) {

    const EPSILON =
        1e-10;


    /* Nol */

    if (
        Math.abs(nilai) <
        EPSILON
    ) {

        return "0";

    }


    /* Satu */

    if (
        Math.abs(
            nilai - 1
        ) < EPSILON
    ) {

        return "1";

    }


    /* Minus satu */

    if (
        Math.abs(
            nilai + 1
        ) < EPSILON
    ) {

        return "-1";

    }


    const tanda =
        nilai < 0
            ? "-"
            : "";


    const angka =
        Math.abs(nilai);


    let pembilangTerbaik =
        Math.round(angka);


    let penyebutTerbaik =
        1;


    let selisihTerbaik =
        Math.abs(
            angka -
            pembilangTerbaik /
            penyebutTerbaik
        );


    /* Cari pecahan terdekat */

    for (
        let penyebut = 1;
        penyebut <= 1000;
        penyebut++
    ) {

        const pembilang =
            Math.round(
                angka *
                penyebut
            );


        const selisih =
            Math.abs(
                angka -
                pembilang /
                penyebut
            );


        if (
            selisih <
            selisihTerbaik
        ) {

            selisihTerbaik =
                selisih;

            pembilangTerbaik =
                pembilang;

            penyebutTerbaik =
                penyebut;

        }


        if (
            selisih <
            EPSILON
        ) {

            break;

        }

    }


    /* Sederhanakan */

    const fpb =
        gcd(
            pembilangTerbaik,
            penyebutTerbaik
        );


    pembilangTerbaik /=
        fpb;


    penyebutTerbaik /=
        fpb;


    /* Bilangan bulat */

    if (
        penyebutTerbaik === 1
    ) {

        return (
            tanda +
            pembilangTerbaik
        );

    }


    /* Pecahan bertingkat */

    return `
        ${tanda}

        <span class="pecahan">

            <span class="pembilang">
                ${pembilangTerbaik}
            </span>

            <span class="garis-pecahan"></span>

            <span class="penyebut">
                ${penyebutTerbaik}
            </span>

        </span>
    `;
}


/* ==========================================
   FPB
========================================== */

function gcd(a, b) {

    a =
        Math.abs(a);

    b =
        Math.abs(b);


    while (
        b !== 0
    ) {

        const sementara =
            b;

        b =
            a % b;

        a =
            sementara;

    }


    return a || 1;
}


/* ==========================================
   RESET
========================================== */

function resetKalkulator() {

    document.getElementById(
        "baris"
    ).value = 2;


    document.getElementById(
        "kolom"
    ).value = 4;


    document.getElementById(
        "matriks"
    ).innerHTML = `

        <div class="kosong">

            Tentukan ukuran matriks,
            kemudian klik
            <b>"Buat Matriks"</b>.

        </div>

    `;


    document.getElementById(
        "hasil"
    ).innerHTML = `

        <div class="kosong">

            Hasil Gauss-Jordan
            akan muncul di sini.

        </div>

    `;


    document.getElementById(
        "pesan"
    ).innerHTML = "";

}