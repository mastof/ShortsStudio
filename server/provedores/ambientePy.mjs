// Ambiente Python da voz (py\.venv na pasta do programa): cria e instala sozinho, sem depender de
// nenhuma outra pasta do computador. Usa o uv quando existe (ele mesmo baixa o Python 3.12);
// senão, um Python 3.10–3.12 já instalado (comando py ou python).
//
//   edge    -> edge-tts                      (voz do Edge, precisa de internet)
//   piper   -> piper-tts                     (voz local rápida)
//   kokoro  -> kokoro + faster-whisper       (voz local + tempo de cada palavra; ~1 GB)
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PADRAO, existe, rodar } from './comum.mjs';

const PACOTES = {
  edge: ['edge-tts'],
  piper: ['edge-tts', 'piper-tts'],
  kokoro: ['edge-tts', 'kokoro', 'soundfile', 'faster-whisper'],
  whisper: ['edge-tts', 'soundfile', 'faster-whisper'],
};
const MODULO = { edge: 'edge_tts', piper: 'piper', kokoro: 'kokoro', whisper: 'faster_whisper' };
export const instalaVoz = (id) => id in PACOTES;

export const sitePackages = (py) => path.join(path.dirname(path.dirname(py)), 'Lib', 'site-packages');
/** O pacote `qual` (edge, piper, kokoro, whisper) está no Python `py`? */
export async function temPacote(py, qual) {
  return (await existe(py)) && existe(path.join(sitePackages(py), MODULO[qual]));
}

/** Python da voz: o do cfg (Conexões) se ele existir; senão o padrão (py\.venv do programa). */
export async function pyVoz(cfg = {}) {
  const escolhido = String(cfg.python || '').trim();
  if (escolhido && (await existe(escolhido))) return escolhido;
  return PADRAO.pyKokoro;
}

export const PASSOS_INSTALAR = (qual) =>
  `Para instalar: abra Conexões, procure o cartão "${qual}" e clique em Testar e depois em Instalar. ` +
  'O programa cria o ambiente Python dele (pasta py\\.venv) e baixa o que falta.';

const SEM_PYTHON =
  'Não achei o uv nem um Python 3.10, 3.11 ou 3.12 neste computador. Faça assim: ' +
  '1) abra o PowerShell; 2) rode: winget install --id=astral-sh.uv -e ' +
  '(ou instale o Python 3.12 em python.org, marcando "Add python.exe to PATH"); ' +
  '3) volte a Conexões e clique em Instalar de novo.';

async function responde(cmd, args) {
  try { const r = await rodar(cmd, args, { timeout: 20000 }); return r.codigo === 0 ? (r.texto + r.stderr).trim() : null; } catch { return null; }
}

/** Acha o uv: PATH ou os lugares onde os instaladores costumam pôr (o PATH do servidor pode estar velho). */
export async function acharUv() {
  const home = os.homedir();
  const locais = [
    process.env.SHORTS_UV, 'uv',
    path.join(home, '.local', 'bin', 'uv.exe'),
    path.join(home, '.cargo', 'bin', 'uv.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Links', 'uv.exe'),
  ].filter(Boolean);
  for (const c of locais) if (await responde(c, ['--version'])) return c;
  return null;
}

/** Python 3.10–3.12 do sistema (o Kokoro ainda não roda no 3.13). -> { cmd, args } | null */
async function acharPython() {
  for (const v of ['3.12', '3.11', '3.10']) if (await responde('py', [`-${v}`, '--version'])) return { cmd: 'py', args: [`-${v}`] };
  for (const c of ['python', 'python3']) {
    const v = await responde(c, ['--version']);
    if (/Python 3\.1[0-2]\./.test(v || '')) return { cmd: c, args: [] };
  }
  return null;
}

function logador(log) {
  return (d) => { const l = String(d).trim().split(/\r?\n/).filter(Boolean).pop(); if (l) log(l.slice(0, 200)); };
}

/** Garante py\.venv. -> { py, uv } */
async function garantirVenv(log) {
  const py = PADRAO.pyStudio;
  const uv = await acharUv();
  if (await existe(py)) return { py, uv };
  const pasta = path.dirname(path.dirname(py));
  await fs.mkdir(path.dirname(pasta), { recursive: true });
  let r;
  if (uv) {
    log('Criando o ambiente Python do programa com o uv (baixa o Python 3.12 se precisar)…');
    r = await rodar(uv, ['venv', '--python', '3.12', pasta], { timeout: 15 * 60000, onStdout: logador(log), onStderr: logador(log) });
  } else {
    const p = await acharPython();
    if (!p) throw new Error(SEM_PYTHON);
    log(`Criando o ambiente Python do programa (${p.cmd} ${p.args.join(' ')})…`);
    r = await rodar(p.cmd, [...p.args, '-m', 'venv', pasta], { timeout: 10 * 60000, onStdout: logador(log), onStderr: logador(log) });
  }
  if (r.codigo !== 0 || !(await existe(py))) throw new Error('Não consegui criar o ambiente Python em ' + pasta + ': ' + String(r.stderr || r.texto).trim().slice(-300));
  return { py, uv };
}

let emCurso = null;
/** Instala o que a voz `qual` precisa no py\.venv do programa. Um por vez. */
export function instalarVoz(qual, log = () => {}) {
  const pacotes = PACOTES[qual];
  if (!pacotes) throw new Error('Sem instalação automática para ' + qual + '.');
  const anterior = emCurso || Promise.resolve();
  const atual = anterior.catch(() => {}).then(async () => {
    const { py, uv } = await garantirVenv(log);
    if (qual === 'kokoro') log('Baixando o Kokoro e o Whisper (perto de 1 GB, pode levar de 5 a 15 minutos)…');
    else log('Instalando ' + pacotes.join(', ') + '…');
    const opc = { timeout: 45 * 60000, onStdout: logador(log), onStderr: logador(log) };
    let r;
    if (uv) r = await rodar(uv, ['pip', 'install', '--python', py, ...pacotes], opc);
    else {
      await rodar(py, ['-m', 'ensurepip', '--upgrade'], { timeout: 5 * 60000 }).catch(() => {});
      r = await rodar(py, ['-m', 'pip', 'install', '--disable-pip-version-check', ...pacotes], opc);
    }
    if (r.codigo !== 0) throw new Error('A instalação falhou: ' + String(r.stderr || r.texto).trim().split(/\r?\n/).slice(-3).join(' | ').slice(-400));
    await fs.mkdir(PADRAO.hfHome, { recursive: true }).catch(() => {});
    log('✓ Pronto: ' + pacotes.join(', ') + ' instalados em ' + path.dirname(path.dirname(py)) + '.');
    return { ok: true, python: py };
  });
  emCurso = atual;
  return atual;
}

/** Edge TTS pronto para usar; se faltar, instala sozinho (é pequeno). -> caminho do Python */
export async function garantirEdge(log = () => {}) {
  if (await temPacote(PADRAO.pyStudio, 'edge')) return PADRAO.pyStudio;
  log('Preparando o Edge TTS neste computador (só na primeira vez)…');
  try { await instalarVoz('edge', log); }
  catch (e) { throw new Error('O Edge TTS ainda não está instalado e não consegui instalar sozinho. ' + e.message); }
  return PADRAO.pyStudio;
}
