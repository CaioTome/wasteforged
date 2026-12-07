#!/usr/bin/env python3
"""
Gera a cópia preenchível (AcroForm) do Kit de Jogo Universal PT-BR:
  Entrada:  docs/06-playkit/playkit-universal-ptbr.html
  Saída:    docs/06-playkit/playkit-universal-ptbr-preenchivel.pdf

Mantém playkit-universal-ptbr.html e playkit-universal-ptbr.pdf intactos.
Usa Playwright (via e2e/node_modules/playwright-core + Google Chrome) para:
  1. Renderizar a variante limpa para preenchimento digital (sem linhas pautadas nos
     blocos multilinha e sem linhas/bolinhas no corpo dos Ativos na Pág. 11).
  2. Extrair coordenadas exatas (em fração da página A4) de todos os campos e controles.
Usa PyMuPDF (fitz) para injetar campos AcroForm nativos com:
  - Fonte automática (0 Tf) + DoNotScroll (sem rolagem; a letra encolhe para caber).
  - Fundo transparente e sem borda extra (visual limpo e print-friendly).
  - Barras de progresso com campo simples por caixa (1-4 ou símbolos).
  - Relógios com marcador clicável individual em cada fatia.
  - Mapa hexagonal (Pág. 12) e Esboço tático (Pág. 15) mantidos estáticos.
"""

from __future__ import annotations

import json
import math
import os
import subprocess
import tempfile
from pathlib import Path

import pymupdf

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent
HTML_PATH = SCRIPT_DIR / "playkit-universal-ptbr.html"
OUTPUT_PDF = SCRIPT_DIR / "playkit-universal-ptbr-preenchivel.pdf"
PLAYWRIGHT_CORE = REPO_ROOT / "e2e" / "node_modules" / "playwright-core"

NODE_EXTRACTOR = r"""
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_CORE);

const htmlPath = process.env.HTML_PATH;
const basePdfPath = process.env.BASE_PDF_PATH;
const layoutJsonPath = process.env.LAYOUT_JSON_PATH;

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1697 } });
  await page.goto('file://' + htmlPath, { waitUntil: 'networkidle' });

  // Ajustes visuais APENAS na cópia preenchível (sem alterar o HTML original):
  // 1. Pág. 11 (Ativos): apagar linhas e bolinhas dentro de .asset-body para campo contínuo multilinha
  // 2. Blocos multilinha narrativos (Pág. 10 Anotações, Pág. 12 Locais, Pág. 13 Conexões, Pág. 18 Cena):
  //    tornar linhas pautadas transparentes para não cruzar com o texto que encolhe automaticamente.
  await page.addStyleTag({
    content: `
      #page-11 .asset-body .asset-ability {
        visibility: hidden !important;
      }
      #page-11 .asset-cat {
        padding-bottom: 3.6mm !important;
      }
      #page-10 .char-notes-wrap .ruled-line,
      #page-12 .loc-lines .ruled-line,
      #page-13 .conn-lines .ruled-line,
      #page-18 .scene-lines .ruled-line {
        border-bottom-color: transparent !important;
      }
    `,
  });

  await page.emulateMedia({ media: 'print' });

  // Exporta PDF base com exatamente as mesmas opções do playkit original
  await page.pdf({
    path: basePdfPath,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });

  // Extrai todas as caixas normalizadas (0..1) em relação a cada <section class="page">
  const fields = await page.evaluate(() => {
    const pages = Array.from(document.querySelectorAll('section.page'));
    const out = [];

    function norm(el, pageRect, pad = {}) {
      const r = el.getBoundingClientRect();
      const ptTop = pad.top || 0;
      const ptBottom = pad.bottom || 0;
      const ptLeft = pad.left || 0;
      const ptRight = pad.right || 0;
      // Em print CSS 1px = 0.75pt (96dpi -> 72pt/in)
      const pxPerPt = 96 / 72;
      const x0 = (r.left + ptLeft * pxPerPt - pageRect.left) / pageRect.width;
      const y0 = (r.top + ptTop * pxPerPt - pageRect.top) / pageRect.height;
      const x1 = (r.right - ptRight * pxPerPt - pageRect.left) / pageRect.width;
      const y1 = (r.bottom - ptBottom * pxPerPt - pageRect.top) / pageRect.height;
      return [x0, y0, x1, y1];
    }

    function addText(pageIdx, name, el, pageRect, opts = {}) {
      const rect = norm(el, pageRect, opts.pad || {});
      if (rect[2] <= rect[0] || rect[3] <= rect[1]) return;
      out.push({
        page: pageIdx,
        kind: 'text',
        name,
        rect,
        multiline: !!opts.multiline,
        align: opts.align || 'left', // left | center | right
      });
    }

    function addCheck(pageIdx, name, el, pageRect, opts = {}) {
      let rect;
      if (opts.customRect) {
        rect = opts.customRect;
      } else {
        rect = norm(el, pageRect, opts.pad || {});
      }
      if (rect[2] <= rect[0] || rect[3] <= rect[1]) return;
      out.push({
        page: pageIdx,
        kind: 'checkbox',
        name,
        rect,
        style: opts.style || 'check',
      });
    }

    function addClockWedges(pageIdx, prefix, svgEl, pageRect) {
      const r = svgEl.getBoundingClientRect();
      const lines = svgEl.querySelectorAll('line');
      const n = lines.length;
      if (n < 2) return;
      const cx = (r.left + r.width / 2 - pageRect.left) / pageRect.width;
      const cy = (r.top + r.height / 2 - pageRect.top) / pageRect.height;
      // Raio útil da circunferência interna do relógio
      const rx = (r.width * 0.44) / pageRect.width;
      const ry = (r.height * 0.44) / pageRect.height;
      // Tamanho do quadradinho clicável em cada fatia (proporcional ao tamanho do relógio e nº de fatias)
      const boxFrac = n <= 4 ? 0.24 : n <= 6 ? 0.20 : n <= 8 ? 0.17 : 0.14;
      const bw = (r.width * boxFrac) / pageRect.width;
      const bh = (r.height * boxFrac) / pageRect.height;
      const radialFactor = n <= 4 ? 0.56 : 0.62;

      for (let k = 0; k < n; k++) {
        const theta = -Math.PI / 2 + (k + 0.5) * (2 * Math.PI / n);
        const wx = cx + rx * radialFactor * Math.cos(theta);
        const wy = cy + ry * radialFactor * Math.sin(theta);
        addCheck(pageIdx, `${prefix}_s${k + 1}`, svgEl, pageRect, {
          customRect: [wx - bw / 2, wy - bh / 2, wx + bw / 2, wy + bh / 2],
        });
      }
    }

    function addProgressBoxes(pageIdx, prefix, trackEl, pageRect, hasXp = false) {
      const boxes = trackEl.querySelectorAll('.pt-box');
      boxes.forEach((box, i) => {
        // Em legados, deixa um pequeno espaço inferior para não cobrir as caixinhas de XP
        addText(pageIdx, `${prefix}_b${i + 1}`, box, pageRect, {
          align: 'center',
          pad: { top: 1, bottom: hasXp ? 4.5 : 1, left: 1, right: 1 },
        });
        if (hasXp) {
          const xps = box.querySelectorAll('.xp-box');
          xps.forEach((xp, j) => {
            addCheck(pageIdx, `${prefix}_b${i + 1}_xp${j + 1}`, xp, pageRect, {
              pad: { top: -0.4, bottom: -0.4, left: -0.4, right: -0.4 },
            });
          });
        }
      });
    }

    pages.forEach((sec, pageIdx) => {
      const pid = sec.id;
      const pr = sec.getBoundingClientRect();

      // ---------------- PÁGINA 4: Tabelas d100 em branco nos Movimentos ----------------
      if (pid === 'page-4') {
        const tables = sec.querySelectorAll('table.blank-move-oracle');
        tables.forEach((tbl, ti) => {
          const cells = tbl.querySelectorAll('td.write-cell');
          cells.forEach((cell, ci) => {
            // Preserva a célula mecânica "Role duas vezes"
            if (cell.textContent.trim().length > 0) return;
            addText(pageIdx, `p4_tbl${ti + 1}_r${ci + 1}`, cell, pr, {
              pad: { top: 0.3, bottom: 0.3, left: 1.5, right: 1.5 },
            });
          });
        });
      }

      // ---------------- PÁGINA 10: Ficha Principal do Personagem ----------------
      if (pid === 'page-10') {
        // Nome, Pronomes, Codinome
        sec.querySelectorAll('.char-id .field-bar').forEach((el, i) => {
          addText(pageIdx, `p10_id_${i + 1}`, el, pr, {
            pad: { top: 7.8, bottom: 0.6, left: 3.5, right: 3.5 },
          });
        });
        // Características (multilinha)
        const traits = sec.querySelector('.char-traits');
        if (traits) {
          addText(pageIdx, 'p10_caracteristicas', traits, pr, {
            multiline: true,
            pad: { top: 9.0, bottom: 1.5, left: 3.5, right: 3.5 },
          });
        }
        // Coluna esquerda: Ímpeto (+10 a -6) — checkbox discreto à direita do número
        sec.querySelectorAll('.left-rail .mom-cells .rail-cell').forEach((el, i) => {
          const r = el.getBoundingClientRect();
          const pxPerPt = 96 / 72;
          const sz = 7.5 * pxPerPt;
          const x1 = r.right - 2.2 * pxPerPt;
          const x0 = x1 - sz;
          const cy = (r.top + r.bottom) / 2;
          addCheck(pageIdx, `p10_impeto_${i + 1}`, el, pr, {
            customRect: [
              (x0 - pr.left) / pr.width,
              (cy - sz / 2 - pr.top) / pr.height,
              (x1 - pr.left) / pr.width,
              (cy + sz / 2 - pr.top) / pr.height,
            ],
          });
        });
        // Máximo e Reinício
        sec.querySelectorAll('.left-rail .rail-box').forEach((el, i) => {
          addText(pageIdx, `p10_impeto_box_${i + 1}`, el, pr, {
            align: 'center',
            pad: { top: 9.5, bottom: 1.0, left: 2, right: 2 },
          });
        });
        // Coluna direita: Saúde, Espírito, Suprimentos, 4º Medidor
        sec.querySelectorAll('.right-rail .meter-block').forEach((blk, bi) => {
          const blankHead = blk.querySelector('.rail-head.blank-head');
          if (blankHead) {
            addText(pageIdx, 'p10_medidor4_titulo', blankHead, pr, {
              align: 'center',
              pad: { top: 0.5, bottom: 0.5, left: 1.5, right: 1.5 },
            });
          }
          blk.querySelectorAll('.rail-cell').forEach((el, ci) => {
            const r = el.getBoundingClientRect();
            const pxPerPt = 96 / 72;
            const sz = 7.5 * pxPerPt;
            const x1 = r.right - 2.2 * pxPerPt;
            const x0 = x1 - sz;
            const cy = (r.top + r.bottom) / 2;
            addCheck(pageIdx, `p10_medidor${bi + 1}_c${ci + 1}`, el, pr, {
              customRect: [
                (x0 - pr.left) / pr.width,
                (cy - sz / 2 - pr.top) / pr.height,
                (x1 - pr.left) / pr.width,
                (cy + sz / 2 - pr.top) / pr.height,
              ],
            });
          });
        });
        // Atributos (5 caixas)
        sec.querySelectorAll('.stats-row .stat-box').forEach((box, i) => {
          addText(pageIdx, `p10_stat_${i + 1}`, box, pr, {
            align: 'center',
            pad: { top: 2.5, bottom: 12.5, left: 3, right: 3 },
          });
        });
        // Legados (3 trilhas + radio "10" + caixas + XP)
        sec.querySelectorAll('.legacies-wrap .legacy-row').forEach((row, i) => {
          const tenRadio = row.querySelector('.ten-mark .radio');
          if (tenRadio) {
            addCheck(pageIdx, `p10_legado${i + 1}_10`, tenRadio, pr, {
              pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
            });
          }
          const track = row.querySelector('.progress-track');
          if (track) addProgressBoxes(pageIdx, `p10_legado${i + 1}`, track, pr, true);
        });
        // Voto de Origem
        const vowBar = sec.querySelector('.vow-input-bar');
        if (vowBar) {
          addText(pageIdx, 'p10_voto_origem', vowBar, pr, {
            pad: { top: 1.5, bottom: 1.5, left: 4, right: 4 },
          });
        }
        const vowTrack = sec.querySelector('.vow-track .progress-track');
        if (vowTrack) addProgressBoxes(pageIdx, 'p10_voto_track', vowTrack, pr, false);
        // Impactos (radios)
        sec.querySelectorAll('.impacts-grid .radio').forEach((el, i) => {
          addCheck(pageIdx, `p10_impacto_${i + 1}`, el, pr, {
            pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
          });
        });
        // Outros Impactos (radio + linha de texto)
        sec.querySelectorAll('.other-impacts .other-line').forEach((line, i) => {
          const rad = line.querySelector('.radio');
          if (rad) {
            addCheck(pageIdx, `p10_outro_impacto_cb_${i + 1}`, rad, pr, {
              pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
            });
          }
          const uline = line.querySelector('.u-line');
          if (uline) {
            addText(pageIdx, `p10_outro_impacto_txt_${i + 1}`, uline, pr, {
              pad: { top: -4.5, bottom: 0.5, left: 1, right: 1 },
            });
          }
        });
        // Anotações (1 único campo multilinha contínuo ocupando toda .notes-area)
        const notesArea = sec.querySelector('.char-notes-wrap .notes-area');
        if (notesArea) {
          addText(pageIdx, 'p10_anotacoes', notesArea, pr, {
            multiline: true,
            pad: { top: 1.5, bottom: 1.5, left: 1.5, right: 1.5 },
          });
        }
      }

      // ---------------- PÁGINA 11: Planilha de Ativos (3x3) ----------------
      if (pid === 'page-11') {
        sec.querySelectorAll('.asset-card').forEach((card, i) => {
          const cat = card.querySelector('.asset-cat');
          if (cat) {
            addText(pageIdx, `p11_ativo${i + 1}_cat`, cat, pr, {
              pad: { top: 5.5, bottom: 0.6, left: 0.5, right: 0.5 },
            });
          }
          const name = card.querySelector('.asset-name');
          if (name) {
            addText(pageIdx, `p11_ativo${i + 1}_nome`, name, pr, {
              pad: { top: 6.2, bottom: 0.6, left: 0.5, right: 0.5 },
            });
          }
          const body = card.querySelector('.asset-body');
          if (body) {
            addText(pageIdx, `p11_ativo${i + 1}_desc`, body, pr, {
              multiline: true,
              pad: { top: 2, bottom: 2, left: 3, right: 3 },
            });
          }
          const footer = card.querySelector('.asset-footer-box');
          if (footer) {
            addText(pageIdx, `p11_ativo${i + 1}_rodape`, footer, pr, {
              align: 'center',
              pad: { top: 1.5, bottom: 1.5, left: 2.5, right: 2.5 },
            });
          }
        });
      }

      // ---------------- PÁGINA 12: Planilha de Mapa (Mapa estático, só textos) ----------------
      if (pid === 'page-12') {
        sec.querySelectorAll('.sector-header .field-bar').forEach((el, i) => {
          addText(pageIdx, `p12_header_${i + 1}`, el, pr, {
            pad: { top: 7.8, bottom: 0.6, left: 3.5, right: 3.5 },
          });
        });
        sec.querySelectorAll('.loc-card').forEach((card, i) => {
          const title = card.querySelector('.loc-title-bar');
          if (title) {
            addText(pageIdx, `p12_local${i + 1}_titulo`, title, pr, {
              pad: { top: 1, bottom: 1, left: 3, right: 3 },
            });
          }
          const lines = card.querySelector('.loc-lines');
          if (lines) {
            addText(pageIdx, `p12_local${i + 1}_notas`, lines, pr, {
              multiline: true,
              pad: { top: 1.5, bottom: 1.5, left: 2, right: 2 },
            });
          }
        });
      }

      // ---------------- PÁGINA 13: Planilha de Conexões e Especialistas ----------------
      if (pid === 'page-13') {
        sec.querySelectorAll('.conn-block').forEach((blk, i) => {
          blk.querySelectorAll('.conn-toggles .radio').forEach((rad, ri) => {
            addCheck(pageIdx, `p13_conn${i + 1}_toggle_${ri + 1}`, rad, pr, {
              pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
            });
          });
          blk.querySelectorAll('.conn-left .field-bar').forEach((fb, fi) => {
            addText(pageIdx, `p13_conn${i + 1}_f${fi + 1}`, fb, pr, {
              pad: { top: 7.2, bottom: 0.5, left: 3, right: 3 },
            });
          });
          blk.querySelectorAll('.ranks-row .radio').forEach((rad, ri) => {
            addCheck(pageIdx, `p13_conn${i + 1}_rank_${ri + 1}`, rad, pr, {
              pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
            });
          });
          const track = blk.querySelector('.progress-track');
          if (track) addProgressBoxes(pageIdx, `p13_conn${i + 1}_track`, track, pr, false);
          const lines = blk.querySelector('.conn-lines');
          if (lines) {
            addText(pageIdx, `p13_conn${i + 1}_notas`, lines, pr, {
              multiline: true,
              pad: { top: 1, bottom: 1, left: 1.5, right: 1.5 },
            });
          }
        });
      }

      // ---------------- PÁGINA 14: Planilha de Trilhas de Progresso ----------------
      if (pid === 'page-14') {
        sec.querySelectorAll('.prog-item').forEach((item, i) => {
          const fb = item.querySelector('.field-bar');
          if (fb) {
            addText(pageIdx, `p14_prog${i + 1}_titulo`, fb, pr, {
              pad: { top: 1, bottom: 1, left: 3, right: 3 },
            });
          }
          item.querySelectorAll('.ranks-row .radio').forEach((rad, ri) => {
            addCheck(pageIdx, `p14_prog${i + 1}_rank_${ri + 1}`, rad, pr, {
              pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
            });
          });
          const track = item.querySelector('.progress-track');
          if (track) addProgressBoxes(pageIdx, `p14_prog${i + 1}_track`, track, pr, false);
          // Híbrido: linha-a-linha em Trilhas de Progresso
          item.querySelectorAll('.prog-lines .ruled-line').forEach((rl, li) => {
            addText(pageIdx, `p14_prog${i + 1}_l${li + 1}`, rl, pr, {
              pad: { top: 0.4, bottom: 0.6, left: 1, right: 1 },
            });
          });
        });
      }

      // ---------------- PÁGINA 15: Planilha de Desafio de Combate ----------------
      if (pid === 'page-15') {
        sec.querySelectorAll('.combat-obj').forEach((obj, i) => {
          const fb = obj.querySelector('.field-bar');
          if (fb) {
            addText(pageIdx, `p15_obj${i + 1}_titulo`, fb, pr, {
              pad: { top: 0.8, bottom: 0.8, left: 2.5, right: 2.5 },
            });
          }
          obj.querySelectorAll('.ranks-row .radio').forEach((rad, ri) => {
            addCheck(pageIdx, `p15_obj${i + 1}_rank_${ri + 1}`, rad, pr, {
              pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
            });
          });
          const track = obj.querySelector('.progress-track');
          if (track) addProgressBoxes(pageIdx, `p15_obj${i + 1}_track`, track, pr, false);
        });
        // Relógios de Combate
        sec.querySelectorAll('.combat-clock-slot').forEach((slot, i) => {
          const nameEl = slot.querySelector('.combat-clock-name');
          if (nameEl) {
            addText(pageIdx, `p15_relogio${i + 1}_nome`, nameEl, pr, {
              pad: { top: 7.5, bottom: 0.5, left: 2, right: 2 },
            });
          }
          slot.querySelectorAll('.clock-choice').forEach((ch, ci) => {
            const rad = ch.querySelector('.radio');
            if (rad) {
              addCheck(pageIdx, `p15_relogio${i + 1}_opt_${ci + 1}`, rad, pr, {
                pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
              });
            }
            const svg = ch.querySelector('svg.clock-svg');
            if (svg) addClockWedges(pageIdx, `p15_relogio${i + 1}_c${ci + 1}`, svg, pr);
          });
        });
        // Inimigos (Híbrido: linha-a-linha)
        sec.querySelectorAll('.combat-foes-box .foes-lines .ruled-line').forEach((rl, li) => {
          addText(pageIdx, `p15_inimigo_l${li + 1}`, rl, pr, {
            pad: { top: 0.4, bottom: 0.6, left: 1.5, right: 1.5 },
          });
        });
        // Área de Esboço (.sketch-area): mantida estática conforme alinhamento
      }

      // ---------------- PÁGINA 16: Planilha de Oráculos ----------------
      if (pid === 'page-16') {
        sec.querySelectorAll('.oracle-card').forEach((card, i) => {
          const fb = card.querySelector('.field-bar');
          if (fb) {
            addText(pageIdx, `p16_oraculo${i + 1}_titulo`, fb, pr, {
              pad: { top: 1, bottom: 1, left: 3, right: 3 },
            });
          }
          card.querySelectorAll('table.blank-oracle tbody tr').forEach((tr, ri) => {
            const tds = tr.querySelectorAll('td');
            if (tds.length >= 2) {
              addText(pageIdx, `p16_oraculo${i + 1}_r${ri + 1}`, tds[1], pr, {
                pad: { top: 0.3, bottom: 0.3, left: 1.5, right: 1.5 },
              });
            }
          });
        });
      }

      // ---------------- PÁGINA 17: Planilha de Relógios ----------------
      if (pid === 'page-17') {
        sec.querySelectorAll('.clock-card').forEach((card, i) => {
          const fb = card.querySelector('.field-bar');
          if (fb) {
            addText(pageIdx, `p17_relogio${i + 1}_titulo`, fb, pr, {
              pad: { top: 1, bottom: 1, left: 3, right: 3 },
            });
          }
          card.querySelectorAll('.clock-opt').forEach((opt, oi) => {
            const rad = opt.querySelector('.radio');
            if (rad) {
              addCheck(pageIdx, `p17_relogio${i + 1}_opt_${oi + 1}`, rad, pr, {
                pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
              });
            }
            const svg = opt.querySelector('svg.clock-svg');
            if (svg) addClockWedges(pageIdx, `p17_relogio${i + 1}_c${oi + 1}`, svg, pr);
          });
          // Híbrido: linha-a-linha em Relógios
          card.querySelectorAll('.clock-lines .ruled-line').forEach((rl, li) => {
            addText(pageIdx, `p17_relogio${i + 1}_l${li + 1}`, rl, pr, {
              pad: { top: 0.4, bottom: 0.6, left: 1, right: 1 },
            });
          });
        });
      }

      // ---------------- PÁGINA 18: Planilha de Desafios de Cena ----------------
      if (pid === 'page-18') {
        sec.querySelectorAll('.scene-card').forEach((card, i) => {
          const fb = card.querySelector('.field-bar');
          if (fb) {
            addText(pageIdx, `p18_cena${i + 1}_titulo`, fb, pr, {
              pad: { top: 1, bottom: 1, left: 3, right: 3 },
            });
          }
          const svg = card.querySelector('.scene-clock svg.clock-svg');
          if (svg) addClockWedges(pageIdx, `p18_cena${i + 1}_relogio`, svg, pr);
          card.querySelectorAll('.ranks-row .radio').forEach((rad, ri) => {
            addCheck(pageIdx, `p18_cena${i + 1}_rank_${ri + 1}`, rad, pr, {
              pad: { top: -0.8, bottom: -0.8, left: -0.8, right: -0.8 },
            });
          });
          const track = card.querySelector('.progress-track');
          if (track) addProgressBoxes(pageIdx, `p18_cena${i + 1}_track`, track, pr, false);
          // Multilinha contínuo nas notas de cena
          const lines = card.querySelector('.scene-lines');
          if (lines) {
            addText(pageIdx, `p18_cena${i + 1}_notas`, lines, pr, {
              multiline: true,
              pad: { top: 1, bottom: 1, left: 1.5, right: 1.5 },
            });
          }
        });
      }

      // ---------------- PÁGINA 19: Registro de Recursos / Tesouro ----------------
      if (pid === 'page-19') {
        sec.querySelectorAll('.treasury-left .field-bar').forEach((fb, i) => {
          addText(pageIdx, `p19_header_${i + 1}`, fb, pr, {
            pad: { top: 7.2, bottom: 0.5, left: 3, right: 3 },
          });
        });
        const upkeep = sec.querySelector('.upkeep-box');
        if (upkeep) {
          addText(pageIdx, 'p19_manutencao', upkeep, pr, {
            align: 'center',
            pad: { top: 10.5, bottom: 1.5, left: 2.5, right: 2.5 },
          });
        }
        sec.querySelectorAll('.ledger-col').forEach((col, ci) => {
          col.querySelectorAll('.ledger-row').forEach((row, ri) => {
            const sq = row.querySelector('.sq-box');
            if (sq) {
              addCheck(pageIdx, `p19_col${ci + 1}_r${ri + 1}_sq`, sq, pr, {
                pad: { top: -0.6, bottom: -0.6, left: -0.6, right: -0.6 },
              });
            }
            const line = row.querySelector('.ledger-line');
            if (line) {
              const lr = line.getBoundingClientRect();
              const rr = row.getBoundingClientRect();
              const pxPerPt = 96 / 72;
              const x0 = (lr.left + 1 * pxPerPt - pr.left) / pr.width;
              const x1 = (lr.right - 1 * pxPerPt - pr.left) / pr.width;
              const y0 = (rr.top + 0.5 * pxPerPt - pr.top) / pr.height;
              const y1 = (rr.bottom - 0.8 * pxPerPt - pr.top) / pr.height;
              if (x1 > x0 && y1 > y0) {
                out.push({
                  page: pageIdx,
                  kind: 'text',
                  name: `p19_col${ci + 1}_r${ri + 1}_item`,
                  rect: [x0, y0, x1, y1],
                  multiline: false,
                  align: 'left',
                });
              }
            }
            row.querySelectorAll('.val-dot').forEach((dot, di) => {
              addCheck(pageIdx, `p19_col${ci + 1}_r${ri + 1}_v${di + 1}`, dot, pr, {
                pad: { top: -0.6, bottom: -0.6, left: -0.6, right: -0.6 },
              });
            });
          });
        });
      }
    });

    return out;
  });

  fs.writeFileSync(layoutJsonPath, JSON.stringify({ pageCount: await page.locator('section.page').count(), fields }, null, 2));
  await browser.close();
})();
"""


def build_fillable_pdf() -> None:
    if not HTML_PATH.exists():
        raise FileNotFoundError(f"HTML não encontrado: {HTML_PATH}")
    if not PLAYWRIGHT_CORE.exists():
        raise FileNotFoundError(f"playwright-core não encontrado em: {PLAYWRIGHT_CORE}")

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        extractor_js = tmp / "extract.js"
        base_pdf = tmp / "base.pdf"
        layout_json = tmp / "layout.json"
        extractor_js.write_text(NODE_EXTRACTOR, encoding="utf-8")

        env = os.environ.copy()
        env["PLAYWRIGHT_CORE"] = str(PLAYWRIGHT_CORE)
        env["HTML_PATH"] = str(HTML_PATH)
        env["BASE_PDF_PATH"] = str(base_pdf)
        env["LAYOUT_JSON_PATH"] = str(layout_json)

        print("1/2 Renderizando PDF base e extraindo coordenadas via Chromium...")
        subprocess.run(["node", str(extractor_js)], env=env, check=True)

        data = json.loads(layout_json.read_text(encoding="utf-8"))
        fields = data["fields"]
        print(f"    Extraídos {len(fields)} campos em {data['pageCount']} páginas.")

        print("2/2 Injetando campos AcroForm (fonte Auto + DoNotScroll) via PyMuPDF...")
        doc = pymupdf.open(base_pdf)
        if len(doc) != 20:
            raise RuntimeError(f"Esperadas 20 páginas, obtidas {len(doc)}")

        # Fontes padrão PDF Base14 para AcroForm (WinAnsiEncoding garante acentos PT-BR)
        helv_xref = doc.get_new_xref()
        doc.update_object(
            helv_xref,
            "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
        )
        zadb_xref = doc.get_new_xref()
        doc.update_object(
            zadb_xref,
            "<< /Type /Font /Subtype /Type1 /BaseFont /ZapfDingbats >>",
        )

        # Appearance streams compartilhados para checkboxes (vetorial limpo, escala para qualquer tamanho)
        ap_on_xref = doc.get_new_xref()
        doc.update_object(
            ap_on_xref,
            "<< /Type /XObject /Subtype /Form /BBox [0 0 10 10] /Resources << >> >>",
        )
        doc.update_stream(
            ap_on_xref,
            b"q 0.08 0.10 0.14 RG 1.7 w 1 J 1 j 1.6 5.2 m 4.1 2.2 l 8.5 7.9 l S Q",
        )

        ap_off_xref = doc.get_new_xref()
        doc.update_object(
            ap_off_xref,
            "<< /Type /XObject /Subtype /Form /BBox [0 0 10 10] /Resources << >> >>",
        )
        doc.update_stream(ap_off_xref, b"")

        align_map = {"left": 0, "center": 1, "right": 2}
        all_field_xrefs: list[int] = []
        page_annots: dict[int, list[int]] = {}
        text_count = 0
        check_count = 0

        for f in fields:
            pno = f["page"]
            page = doc[pno]
            pw, ph = page.rect.width, page.rect.height
            nx0, ny0, nx1, ny1 = f["rect"]
            # Converte de coordenadas top-left (HTML/PyMuPDF) para bottom-left (PDF)
            x0 = nx0 * pw
            x1 = nx1 * pw
            y0 = ph - ny1 * ph
            y1 = ph - ny0 * ph
            rect_str = f"[{x0:.2f} {y0:.2f} {x1:.2f} {y1:.2f}]"
            fname = f["name"]

            wxref = doc.get_new_xref()
            if f["kind"] == "text":
                flags = pymupdf.PDF_TX_FIELD_IS_DO_NOT_SCROLL
                if f.get("multiline"):
                    flags |= pymupdf.PDF_TX_FIELD_IS_MULTILINE
                q = align_map.get(f.get("align", "left"), 0)
                obj = (
                    f"<< /Type /Annot /Subtype /Widget /FT /Tx "
                    f"/Rect {rect_str} /T ({fname}) /F 4 /Ff {flags} /Q {q} "
                    f"/DA (/Helv 0 Tf 0.08 0.10 0.14 rg) "
                    f"/BS << /W 0 /S /S >> /MK << >> /V () "
                    f"/P {page.xref} 0 R >>"
                )
                doc.update_object(wxref, obj)
                text_count += 1
            elif f["kind"] == "checkbox":
                obj = (
                    f"<< /Type /Annot /Subtype /Widget /FT /Btn "
                    f"/Rect {rect_str} /T ({fname}) /F 4 "
                    f"/AS /Off /V /Off /BS << /W 0 /S /S >> /MK << /CA (4) >> "
                    f"/AP << /N << /Yes {ap_on_xref} 0 R /Off {ap_off_xref} 0 R >> >> "
                    f"/P {page.xref} 0 R >>"
                )
                doc.update_object(wxref, obj)
                check_count += 1

            all_field_xrefs.append(wxref)
            page_annots.setdefault(pno, []).append(wxref)

        # Anexa widgets ao /Annots de cada página (preservando links internos existentes)
        for pno, wrefs in page_annots.items():
            page = doc[pno]
            existing = doc.xref_get_key(page.xref, "Annots")
            refs_str = " ".join(f"{x} 0 R" for x in wrefs)
            if existing[0] == "array":
                inner = existing[1].strip()[1:-1].strip()
                combined = f"[{inner} {refs_str}]" if inner else f"[{refs_str}]"
            else:
                combined = f"[{refs_str}]"
            doc.xref_set_key(page.xref, "Annots", combined)

        # Registra /AcroForm no catálogo com NeedAppearances=true
        acro_xref = doc.get_new_xref()
        fields_arr = " ".join(f"{x} 0 R" for x in all_field_xrefs)
        doc.update_object(
            acro_xref,
            f"<< /Fields [{fields_arr}] /NeedAppearances true "
            f"/DA (/Helv 0 Tf 0.08 0.10 0.14 rg) "
            f"/DR << /Font << /Helv {helv_xref} 0 R /ZaDb {zadb_xref} 0 R >> >> >>",
        )
        doc.xref_set_key(doc.pdf_catalog(), "AcroForm", f"{acro_xref} 0 R")

        doc.save(
            OUTPUT_PDF,
            garbage=1,
            deflate=True,
        )
        doc.close()

        print(f"    Salvo: {OUTPUT_PDF}")
        print(f"    Total de widgets: {text_count} campos de texto + {check_count} caixas clicáveis = {text_count + check_count}")


if __name__ == "__main__":
    build_fillable_pdf()
