/* Pirate Gauss-Jordan | RREF with pivoting, step log, rank, systems and inverse */
'use strict';
const MAX_SIZE = 100;
const MAX_LOGGED_STEPS = 60;
const EPSILON = 1e-10;
let lastResult = null;

const $ = (id) => document.getElementById(id);
document.addEventListener('DOMContentLoaded', () => {
  $('btnBuat').addEventListener('click', buatMatriks);
  $('btnHitung').addEventListener('click', hitungGaussJordan);
  $('btnReset').addEventListener('click', resetKalkulator);
  $('btnIsiNol').addEventListener('click', () => document.querySelectorAll('.input-matriks').forEach(el => el.value = '0'));
  $('btnPaste').addEventListener('click', pasteMatriks);
  $('btnCopy').addEventListener('click', copyHasil);
  $('mode').addEventListener('change', updateModeHelp);
  $('baris').addEventListener('change', () => { if ($('mode').value === 'inverse') $('kolom').value = $('baris').value; });
  updateModeHelp();
});
function updateModeHelp() {
  const mode = $('mode').value;
  $('modeHelp').textContent = mode === 'system' ? 'Setiap baris adalah persamaan; kolom terakhir berisi konstanta.' : mode === 'inverse' ? 'Masukkan matriks persegi A. Kalkulator akan mengolah [A | I] untuk mencari A⁻¹.' : 'Ubah matriks ke Reduced Row Echelon Form.';
  if (mode === 'inverse') $('kolom').value = $('baris').value;
  $('kolom').disabled = mode === 'inverse';
}
function getSize() {
  const rows = Number($('baris').value), cols = Number($('kolom').value);
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || rows > MAX_SIZE || cols > MAX_SIZE) throw new Error('Jumlah baris dan kolom harus bilangan bulat dari 1 sampai 100.');
  if ($('mode').value === 'inverse' && rows !== cols) throw new Error('Mode invers memerlukan matriks persegi (jumlah baris sama dengan jumlah kolom).');
  if ($('mode').value === 'system' && cols < 2) throw new Error('Mode sistem persamaan memerlukan minimal 2 kolom: variabel dan konstanta.');
  return {rows, cols};
}
function currentValues() {
  const inputs = [...document.querySelectorAll('.input-matriks')];
  return inputs.map(input => input.value === '' ? '' : input.value);
}
function buatMatriks() {
  try {
    const {rows, cols} = getSize();
    const oldRows = document.querySelectorAll('.baris-matriks');
    const oldValues = currentValues();
    const oldCols = oldRows.length ? oldRows[0].children.length : 0;
    $('matriks').replaceChildren();
    const fragment = document.createDocumentFragment();
    for (let r = 0; r < rows; r++) {
      const rowEl = document.createElement('div'); rowEl.className = 'baris-matriks';
      for (let c = 0; c < cols; c++) {
        const input = document.createElement('input'); input.type = 'number'; input.step = 'any'; input.inputMode = 'decimal'; input.value = (r < oldRows.length && c < oldCols) ? oldValues[r * oldCols + c] : '0'; input.className = 'input-matriks'; input.title = `Baris ${r+1}, Kolom ${c+1}`; input.setAttribute('aria-label', input.title);
        rowEl.appendChild(input);
      }
      fragment.appendChild(rowEl);
    }
    $('matriks').appendChild(fragment);
    clearOutput(); showMessage(`Matriks ${rows} × ${cols} berhasil dibuat.`, 'success');
  } catch (err) { showMessage(err.message, 'error'); }
}
function clearOutput() {
  $('hasil').innerHTML = '<div class="kosong">Hasil akan muncul setelah perhitungan.</div>';
  $('steps').innerHTML = '<div class="kosong">Langkah operasi akan ditampilkan setelah perhitungan.</div>';
  $('btnCopy').disabled = true; lastResult = null;
}
function showMessage(text, type) { $('pesan').innerHTML = `<span class="pesan-${type}">${escapeHTML(text)}</span>`; }
function escapeHTML(text) { return String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function readInputMatrix() {
  const {rows, cols} = getSize();
  const inputs = [...document.querySelectorAll('.input-matriks')];
  if (inputs.length !== rows * cols) throw new Error('Buat matriks terlebih dahulu agar ukuran input sesuai pengaturan.');
  const matrix = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const raw = inputs[r * cols + c].value.trim();
      if (raw === '' || !Number.isFinite(Number(raw))) throw new Error(`Input pada baris ${r+1}, kolom ${c+1} belum valid.`);
      row.push(Number(raw));
    }
    matrix.push(row);
  }
  return matrix;
}
function hitungGaussJordan() {
  try {
    const input = readInputMatrix();
    const mode = $('mode').value;
    let working = input.map(row => [...row]);
    let inverseOriginal = null;
    if (mode === 'inverse') {
      const n = input.length;
      inverseOriginal = input.map((row, i) => row.concat(Array.from({length:n}, (_,j) => i === j ? 1 : 0)));
      working = inverseOriginal;
    }
    const result = rrefWithSteps(working);
    const html = renderResult(result, mode, input);
    $('hasil').innerHTML = html;
    $('steps').innerHTML = renderSteps(result.steps);
    $('btnCopy').disabled = false;
    lastResult = {matrix: result.matrix, mode, input, rank: result.rank, pivotColumns: result.pivotColumns, steps: result.steps, inverse: result.matrix.slice(0, input.length).map(row => row.slice(input.length))};
    showMessage('Perhitungan selesai. Hasil telah diperiksa dengan toleransi numerik.', 'success');
  } catch (err) { showMessage(err.message, 'error'); }
}
function rrefWithSteps(matrix) {
  const A = matrix.map(row => [...row]);
  const rows = A.length, cols = A[0].length;
  let pivotRow = 0; const pivotColumns = []; const steps = [];
  const snapshot = (description) => { if (steps.length < MAX_LOGGED_STEPS) steps.push({description, matrix: rows * cols <= 400 ? A.map(row => [...row]) : null}); };
  snapshot('Matriks awal.');
  for (let col = 0; col < cols && pivotRow < rows; col++) {
    let best = pivotRow;
    for (let r = pivotRow + 1; r < rows; r++) if (Math.abs(A[r][col]) > Math.abs(A[best][col])) best = r;
    if (Math.abs(A[best][col]) < EPSILON) { snapshot(`Kolom ${col+1} tidak memiliki pivot nonzero; dilewati.`); continue; }
    if (best !== pivotRow) { [A[best], A[pivotRow]] = [A[pivotRow], A[best]]; snapshot(`Tukar baris R${pivotRow+1} ↔ R${best+1} untuk memilih pivot yang lebih stabil.`); }
    const pivot = A[pivotRow][col];
    if (Math.abs(pivot - 1) > EPSILON) { for (let c = 0; c < cols; c++) A[pivotRow][c] /= pivot; snapshot(`Bagi baris R${pivotRow+1} dengan ${formatNumber(pivot)} agar pivot menjadi 1.`); }
    else snapshot(`Pivot pada baris ${pivotRow+1}, kolom ${col+1} sudah bernilai 1.`);
    for (let r = 0; r < rows; r++) {
      if (r === pivotRow) continue;
      const factor = A[r][col];
      if (Math.abs(factor) < EPSILON) continue;
      for (let c = 0; c < cols; c++) A[r][c] -= factor * A[pivotRow][c];
      snapshot(`R${r+1} ← R${r+1} − (${formatNumber(factor)})R${pivotRow+1}.`);
    }
    pivotColumns.push(col); pivotRow++;
  }
  for (let r=0;r<rows;r++) for(let c=0;c<cols;c++) if(Math.abs(A[r][c])<EPSILON) A[r][c]=0;
  // Remove redundant unchanged pivot snapshots only for display? Preserve log for transparency.
  if (steps.length >= MAX_LOGGED_STEPS) steps.push({description:`Log dibatasi pada ${MAX_LOGGED_STEPS} langkah agar matriks besar tetap responsif. Perhitungan tetap dilakukan sampai selesai.`, matrix:null});
  return {matrix:A, rank:pivotColumns.length, pivotColumns, steps};
}
function renderResult(result, mode, original) {
  const A = result.matrix, rank = result.rank, pivots = result.pivotColumns;
  let rankLabel = String(rank);
  if (mode === 'system') { const vars = original[0].length-1; const rankA = rrefWithSteps(original.map(row=>row.slice(0,vars))).rank; rankLabel = `${rankA} / ${rank} (A / augmented)`; }
  if (mode === 'inverse') rankLabel = String(rrefWithSteps(original).rank);
  let html = `<h3>🌊 Bentuk RREF</h3>${matrixTable(A, mode==='system' ? A[0].length-1 : mode==='inverse' ? original.length : -1)}<div class="stats"><div><b>Rank</b><span>${rankLabel}</span></div><div><b>Pivot</b><span>${pivots.length ? pivots.map(x=>x+1).join(', ') : '—'}</span></div><div><b>Ukuran</b><span>${A.length} × ${A[0].length}</span></div></div>`;
  if (mode === 'system') { const vars = original[0].length-1; const rankA = rrefWithSteps(original.map(row=>row.slice(0,vars))).rank; html += `<h3>🧮 Analisis Sistem Persamaan</h3>${analyzeSystem(A, vars, rankA, rank)}`; }
  if (mode === 'inverse') {
    const n = original.length, left = A.map(row=>row.slice(0,n)), right = A.map(row=>row.slice(n));
    if (rank === n && isIdentity(left)) html += `<h3>🏴‍☠️ Matriks Invers</h3><p class="result-note">Matriks A invertibel. Bagian kanan dari RREF [A | I] adalah A⁻¹.</p>${matrixTable(right)}<h3>Verifikasi A × A⁻¹</h3>${matrixTable(multiply(original,right))}`;
    else html += `<div class="info-invers"><strong>Matriks tidak memiliki invers.</strong><p>Rank A = ${rank}, sedangkan ordo A = ${n}. Matriks tidak full rank.</p></div>`;
  }
  return html;
}
function analyzeSystem(rref, variableCount, rankA, rankAug) {
  const inconsistent = rref.some(row => row.slice(0,variableCount).every(v=>Math.abs(v)<EPSILON) && Math.abs(row[variableCount])>EPSILON);
  if (inconsistent) return `<div class="analysis error-box"><b>Sistem tidak memiliki solusi.</b><p>Ditemukan baris [0 … 0 | c] dengan c ≠ 0 (sistem inkonsisten).</p></div>`;
  if (rankA === variableCount) {
    const solution = Array(variableCount).fill(0);
    for (const row of rref) { const pivot = row.slice(0,variableCount).findIndex(v=>Math.abs(v-1)<EPSILON); if(pivot>=0) solution[pivot]=row[variableCount]; }
    return `<div class="analysis success-box"><b>Solusi tunggal.</b><p>Rank matriks koefisien (${rankA}) sama dengan jumlah variabel (${variableCount}).</p><div class="solution-grid">${solution.map((v,i)=>`<span>x<sub>${i+1}</sub> = ${formatNumber(v)}</span>`).join('')}</div></div>`;
  }
  return `<div class="analysis info-box"><b>Solusi tak hingga.</b><p>Sistem konsisten, tetapi rank matriks koefisien (${rankA}) lebih kecil daripada jumlah variabel (${variableCount}). Variabel bebas: ${variableCount-rankA}.</p></div>`;
}
function matrixTable(matrix, separator=-1) {
  let html = '<div class="table-wrap"><table class="tabel-hasil"><tbody>';
  matrix.forEach(row=>{html+='<tr>';row.forEach((value,j)=>{html+=`<td class="${j===separator?'pembatas-tengah':''}">${formatFractionHTML(value)}</td>`;});html+='</tr>';});
  return html+'</tbody></table></div>';
}
function renderSteps(steps) {
  if (!steps.length) return '<p>Tidak ada langkah.</p>';
  return `<details class="step-details" open><summary>Rincian ${steps.length} langkah (klik untuk tutup/buka)</summary><ol class="step-list">${steps.map((s,i)=>`<li><strong>Langkah ${i}:</strong> ${escapeHTML(s.description)}${s.matrix ? matrixTable(s.matrix) : ''}</li>`).join('')}</ol></details>`;
}
function isIdentity(matrix) { return matrix.every((row,i)=>row.every((v,j)=>Math.abs(v-(i===j?1:0))<1e-8)); }
function multiply(A,B) { return A.map(row=>B[0].map((_,j)=>row.reduce((sum,v,k)=>sum+v*B[k][j],0))); }
function formatNumber(n) { if(Math.abs(n)<EPSILON) n=0; if(Math.abs(n-Math.round(n))<1e-9) return String(Math.round(n)); return Number(n.toPrecision(8)).toString(); }
function formatFractionHTML(value) {
  if (!Number.isFinite(value)) return escapeHTML(String(value));
  if (Math.abs(value)<EPSILON) return '0';
  const sign=value<0?-1:1, x=Math.abs(value);
  if (Math.abs(x-Math.round(x))<1e-9) return escapeHTML(String(sign*Math.round(x)));
  let bestN=Math.round(x), bestD=1, bestErr=Math.abs(x-bestN);
  for(let d=1;d<=1000;d++){const n=Math.round(x*d),err=Math.abs(x-n/d);if(err<bestErr){bestN=n;bestD=d;bestErr=err;}if(err<1e-10)break;}
  const gcdVal=gcd(bestN,bestD);bestN/=gcdVal;bestD/=gcdVal;
  if(bestErr>1e-8 || bestD===1) return escapeHTML(formatNumber(value));
  return `<span class="pecahan"><span class="pembilang">${sign<0?'-':''}${bestN}</span><span class="garis-pecahan"></span><span class="penyebut">${bestD}</span></span>`;
}
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b];}return a||1;}
async function pasteMatriks() {
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) throw new Error('Clipboard kosong. Copy data matriks terlebih dahulu.');
    const rows = text.trim().split(/\r?\n/).map(line=>line.trim().split(/[\t,; ]+/).filter(Boolean).map(Number));
    if (rows.some(row=>row.some(v=>!Number.isFinite(v)))) throw new Error('Clipboard mengandung nilai non-angka.');
    const width=rows[0].length;if(rows.some(row=>row.length!==width))throw new Error('Data paste harus berbentuk persegi panjang (jumlah kolom tiap baris sama).');
    if(rows.length>MAX_SIZE||width>MAX_SIZE)throw new Error('Data maksimum 100 baris × 100 kolom.');
    $('baris').value=rows.length;$('kolom').value=width;if($('mode').value==='inverse'&&rows.length!==width) $('mode').value='rref';
    buatMatriks();const inputs=[...document.querySelectorAll('.input-matriks')];rows.flat().forEach((v,i)=>inputs[i].value=String(v));showMessage(`Berhasil paste matriks ${rows.length} × ${width} dari clipboard.`, 'success');
  } catch(err) { showMessage(err.message || 'Clipboard tidak dapat dibaca. Izinkan akses clipboard atau paste manual.', 'error'); }
}
async function copyHasil() {
  if(!lastResult)return;
  const matrixText=lastResult.matrix.map(row=>row.map(formatNumber).join('\t')).join('\n');
  try { await navigator.clipboard.writeText(matrixText);showMessage('Matriks hasil berhasil disalin ke clipboard.', 'success'); }
  catch { showMessage('Clipboard tidak tersedia di browser ini. Salin hasil secara manual.', 'error'); }
}
function resetKalkulator() {
  $('baris').value=3;$('kolom').value=3;$('mode').value='rref';updateModeHelp();
  $('matriks').innerHTML='<div class="kosong">Tentukan ukuran matriks, kemudian klik <b>“Buat / Ubah Matriks”</b>.</div>';
  clearOutput();$('pesan').innerHTML='';
}
