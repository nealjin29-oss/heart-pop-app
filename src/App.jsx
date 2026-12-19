import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Camera, CheckCircle2, Circle, MapPin, Calendar, DollarSign, AlertCircle, FileText, User, Lock, Download, Image as ImageIcon, BarChart3, Users, LogOut, ChevronDown, ChevronUp, X, ChevronLeft, ChevronRight, CalendarDays, List, HelpCircle, Edit2, Trash2, Save, Maximize2, Loader2, FileSpreadsheet, TrendingUp, Menu, MessageSquare, BookOpen, Clock, Power, Key, Thermometer, Droplets, Wind, Package, Trash, Shirt, Box, Play, Layers, PiggyBank, CreditCard, Coins, ShoppingCart, Percent, UserPlus, UserMinus, PlusCircle, MinusCircle, History, Wallet, Plus, PieChart, ArrowUp, ArrowDown, Calculator, Upload, PenLine } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { CEO_SIGNATURE_URL } from './assets/ceoSignature.js';

// === Firebase Database Integration ===
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, doc, setDoc, deleteDoc, query, addDoc, serverTimestamp, getDoc, updateDoc, increment, arrayUnion, runTransaction, where } from 'firebase/firestore';
import { getStorage, ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';

// =====================================================================
// 💡 Load Firebase Config
// =====================================================================
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {
  apiKey: "AIzaSyAjjEtx4Rkf7yGRaymWf9_tmUzf-yQ16Qg",
  authDomain: "heart-pop.firebaseapp.com",
  projectId: "heart-pop",
  projectName: "heart-pop",
  storageBucket: "heart-pop.firebasestorage.app",
  messagingSenderId: "711616458234",
  appId: "1:711616458234:web:bb3de45e0be2f6102c0843"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

const rawAppId = typeof __app_id !== 'undefined' ? __app_id : 'heart-pop-app-prod';
const appId = rawAppId.replace(/\//g, '_');
const kstDateStr = () => new Date(Date.now() + 9*3600*1000).toISOString().slice(0,10);
const logAsset = async (loc, item, delta, reason, ref='') => {
  try { await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'assetLog'),
    { ts: serverTimestamp(), date: kstDateStr(), loc, item, delta, reason, ref }); } catch(e) {}
};



// =====================================================================
// 💡 Constants (단가 및 설정)
// =====================================================================
const UNIT_PRICES = {
  rice: 2500,  // 쌀 1kg당 가격
  vinyl: 40,   // 포장 비닐 1장당 가격
  tie: 5,      // 빵끈 1개당 가격
};
// 카라멜팝콘
const POPCORN_PRICE = 5000;
const POPCORN_RECIPE = { corn: 0.05, oil: 0.025, sugar: 0.05 }; // kg per bag
const POPCORN_UNIT_PRICES = { corn: 2900, oil: 9000, sugar: 12250 };
const POPCORN_COST_PER_BAG =
  POPCORN_RECIPE.corn * POPCORN_UNIT_PRICES.corn +
  POPCORN_RECIPE.oil  * POPCORN_UNIT_PRICES.oil  +
  POPCORN_RECIPE.sugar* POPCORN_UNIT_PRICES.sugar; // 145+225+612.5 = 982.5원
const ACCOUNT_OPTIONS = ['기업은행', '카뱅1', '카뱅2', '쿠팡와우', '현대카드'];
const WORKER_PINS = (() => { try { return JSON.parse(import.meta.env.VITE_WORKER_PINS || '{}'); } catch { return {}; } })();
const ADMIN_PWD = import.meta.env.VITE_ADMIN_PWD || '';
const getWorkerPin = (name) => WORKER_PINS[name] || '0000';
const HOURLY_RATE = 14000;
const defaultWorkStart = (dateStr) => { const d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date(); const day = d.getDay(); return (day === 0 || day === 6) ? '08:00' : '09:00'; };
const PENSION_RATE  = 0.0475;       // 국민연금 근로자 부담
const HEALTH_RATE   = 0.04067383;   // 건강보험 근로자 부담 (장기요양 포함)
const EMP_INS_RATE  = 0.009;
const EMP_INS_FROM = '2026-12-18'; // 이전 계약은 고용보험 사업주 전액 부담
const empInsRateFor = (date) => (date && date >= EMP_INS_FROM) ? EMP_INS_RATE : 0;        // 고용보험 근로자 부담 (기간제 계약 적용)
const INS_RATE      = PENSION_RATE + HEALTH_RATE + EMP_INS_RATE; // 기간제 전체 공제율
const EMPLOYER_INFO = {
  bizName: '권선동 하트뻥튀기', ceo: '정윤이',
  address: '수원 권선구 장다리로 20, 302호', bizNo: '294-15-02984',
  jobDesc: '뻥튀기 단기 팝업 매장 제조·판매 및 매장 관리',
};
const TIME_OPTIONS_30 = Array.from({length: 36}, (_, i) => {
  const mins = 360 + i * 30;
  return `${String(Math.floor(mins/60)).padStart(2,'0')}:${String(mins%60).padStart(2,'0')}`;
});
const CHIP_FLAVORS = ['과일믹스', '대추', '딸기', '망고', '무화과', '바나나', '복숭아', '사과', '야채믹스', '파인애플', '표고버섯'];
const CHIP_TAXABLE = new Set(['대추', '표고버섯']); // 과세상품
const CHIP_UNIT_PRICE = 13000;
// 마감 리포트의 동결건조칩 기록. 2026-11 이전 리포트는 금액(문자열 포함)만, 이후는 개수+금액이 있다.
const getReportChip = (r) => {
  const cs = r?.chipSales;
  if (!cs) return null;
  const side = (countKey, amountKey) => {
    const hasCount = cs[countKey] !== undefined && cs[countKey] !== '';
    const amount = Number(cs[amountKey]) || (hasCount ? (Number(cs[countKey]) || 0) * CHIP_UNIT_PRICE : 0);
    const count = hasCount ? (Number(cs[countKey]) || 0) : amount / CHIP_UNIT_PRICE;
    return { amount, count, approx: !Number.isInteger(count) };
  };
  const free = side('freeCount', 'freeAmount'), tax = side('taxCount', 'taxAmount');
  return { free, tax, amount: free.amount + tax.amount, count: free.count + tax.count };
};
const TEA_UNIT_PRICE = 6000;
const POP_BAG_PRICE = 5000;
const assetDirFor = (loc) => loc === '상행선' ? '포천방향' : loc === '하행선' ? '세종방향' : null;
const popBagsFrom = (total, chipAmt, teaAmt) => Math.max(0, Math.round((total - chipAmt - teaAmt) / POP_BAG_PRICE)); // 쌍화차 1개
// 마감 리포트의 쌍화차 판매 (2026-12 이후 리포트만)
const getReportTea = (r) => {
  const count = Number(r?.teaSales?.count) || 0;
  // recorded: 쌍화차 칸이 생긴 뒤 제출된 리포트 (0개여도 표시)
  return { count, amount: Number(r?.teaSales?.amount) || count * TEA_UNIT_PRICE, recorded: r?.teaSales != null };
};
const fmtChipCount = (s) => s.approx ? `약 ${Math.round(s.count)}개` : `${s.count}개`;
const CHIP_SALES_INIT = Object.fromEntries(CHIP_FLAVORS.map(f => [f, 0]));
const CHIP_INITIAL_QTY = { '딸기': 100, '표고버섯': 100, '복숭아': 100, '과일믹스': 50, '대추': 50, '망고': 50, '무화과': 50, '바나나': 50, '사과': 50, '야채믹스': 50, '파인애플': 50 };
const calcWorkFromTimes = (start, end, rate = HOURLY_RATE) => {
  if (!start || !end) return null;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const totalMins = (eh*60+em) - (sh*60+sm);
  if (totalMins <= 0) return null;
  const totalHours = totalMins / 60;
  // 근로기준법 제54조: 4시간→30분, 8시간 이상→1시간
  const breakHours = totalHours < 4 ? 0 : totalHours < 8 ? 0.5 : 1;
  const paidHours = totalHours - breakHours;
  return { totalHours, breakHours, paidHours, dailyPay: Math.round(paidHours * rate) };
};
const fmtH = h => h % 1 === 0 ? String(h) : h.toFixed(1);
const buildContractBody = (report, sigUrl, siteName, ceoSigUrl) => {
  const rate = report.hourlyRate || HOURLY_RATE;
  const wc = calcWorkFromTimes(report.workStart, report.workEnd, rate);
  const pension  = (wc && !report.isTemp) ? Math.round(wc.dailyPay * PENSION_RATE) : 0;
  const health   = (wc && !report.isTemp) ? Math.round(wc.dailyPay * HEALTH_RATE)  : 0;
  const empIns   = (wc && !report.isTemp) ? Math.round(wc.dailyPay * empInsRateFor(report.date)) : 0;
  const insTotal = pension + health + empIns;
  const netPay   = wc ? wc.dailyPay - insTotal : 0;
  const s = (t) => `<td style="padding:9px 12px;border:1px solid #ccc;background:#f8f8f8;font-weight:700;font-size:12px;white-space:nowrap">${t}</td>`;
  const d = (t) => `<td style="padding:9px 12px;border:1px solid #ccc;font-size:12.5px">${t}</td>`;
  return `
<h1 style="text-align:center;font-size:20px;letter-spacing:6px;margin-bottom:14px;font-weight:900">단 기 근 로 계 약 서</h1>
<p style="text-align:center;font-size:12px;color:#555;margin-bottom:14px">사업주(이하 "갑")와 근로자(이하 "을")는 다음과 같이 단기근로계약을 체결합니다.</p>
<table style="width:100%;border-collapse:collapse;margin:10px 0">
<tr>${s('사업주')}${d(`${EMPLOYER_INFO.bizName} 대표 ${EMPLOYER_INFO.ceo}`)}</tr>
<tr>${s('근로자 성명')}${d(report.worker)}</tr>
${report.phone ? `<tr>${s('연락처')}${d(report.phone)}</tr>` : ''}
<tr>${s('근로계약기간')}${d(`${report.date} (1일 단기)`)}</tr>
<tr>${s('근무장소')}${d(`${siteName}${report.location ? ' (' + report.location + ')' : ''}`)}</tr>
<tr>${s('업무내용')}${d(EMPLOYER_INFO.jobDesc)}</tr>
<tr>${s('근무시간')}${d(`${report.workStart||'—'} ~ ${report.workEnd||'—'}${wc?'<br><small style="color:#555">총 '+fmtH(wc.totalHours)+'시간 · 휴게 '+Math.round(wc.breakHours*60)+'분(무급) · 유급 '+fmtH(wc.paidHours)+'시간</small>':''}`)}</tr>
<tr>${s('임금')}${d(`시급 ${rate.toLocaleString()}원${wc?`<br><table style="width:100%;border-collapse:collapse;margin:6px 0;font-size:11.5px"><tr><td style="padding:3px 4px;color:#555">일급</td><td style="padding:3px 4px;text-align:right;font-weight:700">${wc.dailyPay.toLocaleString()}원</td></tr>${!report.isTemp?`<tr><td style="padding:3px 4px;color:#c0392b">국민연금 4.75%<small> *</small></td><td style="padding:3px 4px;text-align:right;color:#c0392b">-${pension.toLocaleString()}원</td></tr><tr><td style="padding:3px 4px;color:#c0392b">건강보험 3.595%+장기요양 0.472%<small> *</small></td><td style="padding:3px 4px;text-align:right;color:#c0392b">-${health.toLocaleString()}원</td></tr><tr><td style="padding:3px 4px;color:#c0392b">고용보험 0.9%<small> *</small></td><td style="padding:3px 4px;text-align:right;color:#c0392b">-${empIns.toLocaleString()}원</td></tr><tr style="border-top:1px solid #ccc"><td style="padding:4px 4px;font-weight:700">실지급 예상액<small> *</small></td><td style="padding:4px 4px;text-align:right;font-weight:700;color:#1a6cbf">${netPay.toLocaleString()}원</td></tr>`:''}</table>${!report.isTemp?'<small style="color:#999">* 사회보험 가입기준 해당자에 한함</small>':'<small style="color:#27ae60;font-weight:700">※ 1일 단기근무(급구) — 사회보험 공제 없음</small>'}`:''}<br>지급일: 근무일로부터 7일 이내 · 지급방법: 계좌이체`)}</tr>
<tr>${s('휴게시간')}${d('근로기준법에 따라 4시간 근무 시마다 30분의 휴게시간(무급)이 부여됩니다.')}</tr>
</table>

<div style="margin:12px 0;font-size:12px;line-height:1.8">
<p style="font-weight:700;margin-bottom:4px">【지급 제외 사항】</p>
<p>근무자의 개인사정이나 매장의 사정으로 근무시간이 단축되거나 결근이 생기는 경우에는 해당 시간만큼 시급을 제외하고 지급한다.</p>
</div>

<div style="margin:12px 0;font-size:12px;line-height:1.8">
<p style="font-weight:700;margin-bottom:4px">【근무 준칙 및 위생·복장】</p>
<p>① <strong>근태 및 응대:</strong> "을"은 철저한 위생을 유지하고 고객에게 친절히 응대해야 한다.</p>
<p>② <strong>복장 규정:</strong> 손톱, 두발 및 복장 단정을 철저히 하며, 슬리퍼 착용(크록스 포함)은 절대 금지한다.</p>
<p>③ <strong>비밀 유지:</strong> 근무 중 알게 된 뻥튀기 영업, 서비스 노하우, 매출 및 "을"의 시급·일급 등 급여 정보는 대외비로 하며 외부로 유출하지 않는다.</p>
<p>④ <strong>결제 및 전산:</strong> 고객의 상품 구매 시 계좌이체 결제는 절대 불가함을 안내해야 한다. 현금 거래 시 반드시 포스기(POS)에 입력해야 하며, 현금 결제 누락 적발 시 민형사상 책임을 질 수 있다.</p>
<p>⑤ <strong>물품 제공:</strong> "갑"은 "을"에게 앞치마, 팔토시, 위생 마스크, 이어플러그를 제공하며 "을"은 근무 중 이를 착용해야 한다.</p>
<p>⑥ <strong>보고 의무:</strong> "을"은 "갑"이 제시한 링크를 통해 매 근무일 출근 및 마감 보고를 성실하게 제출할 의무가 있다.</p>
</div>

<div style="margin:12px 0;font-size:12px;line-height:1.8">
<p style="font-weight:700;margin-bottom:4px">【안전 및 기계 관리】</p>
<p>① <strong>기계 청소:</strong> 뻥튀기 기계 및 팝콘 기계는 5시간 가동 시 1회 청소를 원칙으로 한다.</p>
<p>② <strong>작업자 안전:</strong> "을"은 기계 가동 시 화상 및 손 끼임 사고가 발생하지 않도록 각별히 유의한다.</p>
<p>③ <strong>고객 안전 제재:</strong> 고객이 기계에 가까이 오거나 기계를 향해 손을 뻗으려고 할 때, "을"은 사고 예방을 위해 반드시 이를 제재해야 한다.</p>
</div>

<div style="margin:12px 0;font-size:12px;line-height:1.8">
<p style="font-weight:700;margin-bottom:4px">【필수 서류 제출】</p>
<p>"을"은 식품위생법에 따라 근무 시작 전 반드시 유효한 보건증(건강진단결과서)을 "갑"에게 제출해야 한다. 보건증의 유효기간이 종료된 경우, 갱신된 보건증을 즉시 제출해야 한다.</p>
</div>

${report.isTemp ? `
<div style="margin:12px 0;font-size:12px;line-height:1.8;background:#f0fff4;border-left:4px solid #27ae60;padding:10px 14px;border-radius:4px">
<p style="font-weight:700;margin-bottom:4px;color:#1a7a40">【사회보험 미적용 안내 (1일 단기 급구)】</p>
<p>본 계약은 1일 단기근무(급구)로, 국민연금 및 건강보험 근로자 부담분을 공제하지 않습니다. 일급 전액을 지급합니다.</p>
</div>` : `
<div style="margin:12px 0;font-size:12px;line-height:1.8">
<p style="font-weight:700;margin-bottom:4px">【사회보험 적용 기준】</p>
<p>아래 기준에 해당하는 경우 사회보험료(근로자 부담분)를 임금에서 공제하고 지급합니다.</p>
<table style="width:100%;border-collapse:collapse;margin:6px 0;font-size:11.5px">
<tr style="background:#f0f4ff"><td style="padding:5px 8px;border:1px solid #ccc;font-weight:700;width:30%">구분</td><td style="padding:5px 8px;border:1px solid #ccc;font-weight:700">가입 기준</td><td style="padding:5px 8px;border:1px solid #ccc;font-weight:700;text-align:right">근로자 부담률</td></tr>
<tr><td style="padding:5px 8px;border:1px solid #ccc">국민연금</td><td style="padding:5px 8px;border:1px solid #ccc">1개월간 근로일수 8일 이상 또는 근로시간 60시간 이상, 또는 월소득 220만 원 이상</td><td style="padding:5px 8px;border:1px solid #ccc;text-align:right">4.75%</td></tr>
<tr><td style="padding:5px 8px;border:1px solid #ccc">건강보험<br><small style="color:#777">(장기요양 포함)</small></td><td style="padding:5px 8px;border:1px solid #ccc">1개월간 근로일수 8일 이상 또는 근로시간 60시간 이상</td><td style="padding:5px 8px;border:1px solid #ccc;text-align:right">3.595%+0.472%</td></tr>
<tr><td style="padding:5px 8px;border:1px solid #ccc">고용보험</td><td style="padding:5px 8px;border:1px solid #ccc">근로자 원칙 가입 (월 60시간 미만 단시간 근로자는 3개월 이상 계속 근로 시 가입)</td><td style="padding:5px 8px;border:1px solid #ccc;text-align:right">0.9%</td></tr>
</table>
<p style="color:#555;margin-top:4px">사업주(갑)도 동일한 비율을 부담합니다.</p>
</div>`}

<p style="text-align:center;margin:20px 0;font-size:13px">${report.date}</p>
<div style="display:flex;justify-content:space-between;margin-top:20px;gap:16px;font-size:12px;line-height:2">
  <div>
    <strong style="font-size:13px">사업주 (갑)</strong><br>
    상호: ${EMPLOYER_INFO.bizName}<br>
    주소: ${EMPLOYER_INFO.address}<br>
    사업자번호: ${EMPLOYER_INFO.bizNo}<br>
    <span style="display:inline-flex;align-items:center;gap:8px">대표자: ${EMPLOYER_INFO.ceo}${ceoSigUrl ? `<img src="${ceoSigUrl}" style="height:44px;vertical-align:middle"/>` : ''}</span>
  </div>
  <div style="text-align:right">
    <strong style="font-size:13px">근로자 (을)</strong><br>
    성명: ${report.worker}<br>
    ${report.phone ? `연락처: ${report.phone}<br>` : ''}${report.rrn ? `주민등록번호: ${report.rrn}<br>` : ''}서명:<br>
    ${sigUrl ? `<img src="${sigUrl}" style="height:50px;display:block;margin-left:auto;margin-top:4px"/>` : '<div style="width:120px;height:50px;border-bottom:1px solid #333;display:inline-block;margin-top:4px"></div>'}
  </div>
</div>
<p style="margin-top:20px;text-align:center;font-size:11px;color:#888;border-top:1px solid #ddd;padding-top:10px">본 계약서는 전자적으로 작성·보관됩니다.</p>`;
};
const fmtKorDate = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${y}년 ${Number(m)}월 ${Number(d)}일`;
};
const oneYearLater = (s) => { if(!s)return ''; const d=new Date(s); d.setFullYear(d.getFullYear()+1); return d.toISOString().slice(0,10); };
const buildTermContractBody = (contract, sigUrl, ceoSigUrl) => {
  const s = fmtKorDate(contract.contractStart);
  const e = fmtKorDate(contract.contractEnd || oneYearLater(contract.contractStart));
  const today = fmtKorDate(contract.sigDate || getTodayString());
  const rate = contract.hourlyRate || HOURLY_RATE;
  const friPay = rate * 8;
  const satSunPay = rate * 9;
  const weeklyPay = rate * 26;
  const ins = Math.round(weeklyPay * INS_RATE);
  const netPay = weeklyPay - ins;
  return `
<h1 style="text-align:center;font-size:20px;letter-spacing:4px;margin-bottom:4px;font-weight:900">단시간근로자 근로계약서</h1>
<p style="text-align:center;font-size:11px;color:#555;margin-bottom:16px">(포괄임금 및 기간제)</p>
<p style="font-size:12px;margin-bottom:16px;line-height:1.9">사업주 <strong>${EMPLOYER_INFO.bizName}</strong> 대표 <strong>${EMPLOYER_INFO.ceo}</strong>(이하 "갑"이라 함)와 근로자 <strong>${contract.worker}</strong>(이하 "을"이라 함)는 다음과 같이 근로계약을 체결하고 이를 성실히 이행할 것을 약정한다.</p>

<p style="font-weight:700;font-size:13px;margin:14px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px">제1조 (근로계약기간 및 특약사항)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">① 근로계약기간: <strong>${s}</strong>부터 <strong>${e}</strong>까지로 한다.</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">② 특약사항 (자동 종료 조건): 본 사업장은 휴게소 내 단기 팝업 매장으로, 임대인(휴게소)과의 입점 계약 종료 등에 따라 매장이 철수할 경우 본 근로계약은 별도의 해고 예고 없이 해당 철수일(또는 ${e}) 부로 자동 종료(계약 만료)된다. 단, 휴게소와의 팝업 입점 계약이 연장될 경우 "갑"과 "을"의 합의하에 근로계약 기간을 갱신할 수 있다.</p>

<p style="font-weight:700;font-size:13px;margin:14px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px">제2조 (근무장소 및 업무내용)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">① 근무장소: 경기도 용인시 처인구 처인휴게소 1층</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">② 업무내용: 뻥튀기 포장 및 판매, 고객 응대, 매장 정리 등</p>

<p style="font-weight:700;font-size:13px;margin:14px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px">제3조 (근로일 및 근로시간)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">① 근로일: 주 3일 (금·토·일)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">② 근로시간: 금요일 09:00~18:00 (유급 8시간) / 토·일요일 08:00~18:00 (유급 9시간), 주 26시간 근무</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">③ 휴게시간: 근무 중 1시간(무급)</p>

<p style="font-weight:700;font-size:13px;margin:14px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px">제4조 (임금)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">① 포괄시급: <strong>${rate.toLocaleString()}원</strong> (주휴수당 포함 포괄임금)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">② 일급: 금요일 ${friPay.toLocaleString()}원 (${rate.toLocaleString()}원 × 8시간) / 토·일요일 ${satSunPay.toLocaleString()}원 (${rate.toLocaleString()}원 × 9시간)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">③ 주급: ${weeklyPay.toLocaleString()}원 (${friPay.toLocaleString()}원 + ${satSunPay.toLocaleString()}원 × 2일)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">④ 보험료 공제: ${ins.toLocaleString()}원 / 실지급액: <strong>${netPay.toLocaleString()}원</strong></p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">⑤ 임금지급일: 매주 월요일 (전주 금·토·일 근무분)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">⑥ 지급방법: 근로자 명의 계좌 이체</p>

<p style="font-weight:700;font-size:13px;margin:14px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px">제5조 (사회보험 적용)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">① 국민연금 및 건강보험: 단시간 근로자 기준에 따라 적용 여부를 판단하며, 적용 대상자의 경우 근로자 부담분을 임금에서 공제한다.<br/>- 국민연금: 근로자 부담분 4.75%<br/>- 건강보험: 근로자 부담분 3.595%, 장기요양보험: 건강보험료의 13.14% 절반(약 0.472%)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">② 고용보험: 근로자 부담분(0.9%)을 임금에서 공제하며, 사업주 부담분은 별도 납부한다.</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">③ 산재보험: 사업주 전액 부담.</p>

<p style="font-weight:700;font-size:13px;margin:14px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px">제6조 (연차유급휴가)</p>
<p style="font-size:12px;line-height:1.9">근로기준법에 따라 소정근로일수의 80% 이상 출근 시 연차유급휴가를 부여한다. 단, 주 15시간 미만 근로 시에는 근로기준법 제18조 3항에 따라 연차휴가가 적용되지 않을 수 있다.</p>

<p style="font-weight:700;font-size:13px;margin:14px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px">제7조 (계약 해지 및 종료)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">① 계약 기간 만료 시 본 계약은 자동 종료된다.</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">② 근로자의 귀책사유로 인한 계약 해지 시 즉시 종료 가능하다.</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">③ 사업주는 근로기준법 제26조에 따라 해고 예고 의무를 준수한다. 단, 제1조 ②항의 자동 종료 조건에 해당하는 경우 예외로 한다.</p>

<p style="font-weight:700;font-size:13px;margin:14px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px">제8조 (기타)</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">① 본 계약에 명시되지 않은 사항은 근로기준법 및 관련 법령에 따른다.</p>
<p style="font-size:12px;line-height:1.9;margin:0 0 4px 0">② "갑"과 "을"은 본 계약서를 각 1부씩 보관한다.</p>

<div style="margin-top:24px;border:1px solid #ddd;border-radius:8px;padding:16px;background:#fafafa">
  <table style="width:100%;border-collapse:collapse;font-size:12px">
    <tr><td style="width:100px;font-weight:700;padding:6px 0;vertical-align:top">계약일</td><td style="padding:6px 0">${today}</td></tr>
    <tr><td style="font-weight:700;padding:6px 0;vertical-align:top">사업주 (갑)</td><td style="padding:6px 0">${EMPLOYER_INFO.bizName} 대표 ${EMPLOYER_INFO.ceo}<br/>
      ${ceoSigUrl ? `<img src="${ceoSigUrl}" style="height:60px;margin-top:4px"/>` : ''}</td></tr>
    <tr><td style="font-weight:700;padding:6px 0;vertical-align:top">근로자 (을)</td><td style="padding:6px 0">${contract.worker} (서명)<br/>
      ${sigUrl ? `<img src="${sigUrl}" style="height:40px;margin-top:4px"/>` : ''}</td></tr>
  </table>
</div>
<p style="margin-top:16px;text-align:center;font-size:10px;color:#aaa;border-top:1px solid #eee;padding-top:8px">본 계약서는 전자적으로 작성·보관됩니다.</p>`;
};
const CONTRACT_STYLE = `body{font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;max-width:700px;margin:30px auto;padding:20px;color:#111}@media print{body{margin:10px}}`;
const printContract = (report, sigUrl, siteName, ceoSigUrl) => {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>단기근로계약서_${report.worker}_${report.date}</title><style>${CONTRACT_STYLE}</style></head><body>${buildContractBody(report, sigUrl, siteName, ceoSigUrl)}<script>window.onload=function(){window.print();}<\/script></body></html>`);
  w.document.close();
};
const printMonthlyContracts = (reports, siteName, ceoSigUrl) => {
  const valid = reports.filter(r => r.workStart);
  if (!valid.length) { alert('근무시간이 기록된 계약서가 없습니다.'); return; }
  const pages = valid.map((r,i) => `<div${i<valid.length-1?' style="page-break-after:always"':''}>${buildContractBody(r, r.contractSig||r.signatureData||'', siteName, ceoSigUrl)}</div>`).join('');
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>월간 단기근로계약서 (${siteName})</title><style>${CONTRACT_STYLE}</style></head><body>${pages}<script>setTimeout(()=>window.print(),500)<\/script></body></html>`);
  w.document.close();
};

// --- Helper Functions for Formatting ---
const formatComma = (val) => {
  if (!val && val !== 0) return '';
  const num = val.toString().replace(/[^0-9]/g, '');
  return num ? Number(num).toLocaleString() : '';
};

const parseComma = (val) => {
  return val.toString().replace(/[^0-9]/g, '');
};

// 고정 매니저 리스트 (사용자 요청에 의해 비움 -> DB에서 수동 등록한 이름만 불러옴)
const managerList = [];
const STATIC_WORKERS = ['정윤이', '황진웅', '김정희'];

// 비용 카테고리 리스트
const COST_CATEGORIES = [
  '재료', '급여', '소모품', '비품', '장비 구입', '보험료', '식비', 
  '임차료', '교통비', '차량유지비', '배송비(우편 및 용달)', '기타'
];

// 은은한 파스텔 매니저 컬러맵 적용
const managerColorMap = {
  '정윤이': 'bg-blue-50 text-blue-700 border-blue-200',
  '황진웅': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  '김정희': 'bg-amber-50 text-amber-700 border-amber-200',
  'default': 'bg-gray-50 text-gray-700 border-gray-200'
};

const dynamicColors = [
  'bg-cyan-50 text-cyan-700 border-cyan-200',
  'bg-indigo-50 text-indigo-700 border-indigo-200',
  'bg-orange-50 text-orange-700 border-orange-200',
  'bg-teal-50 text-teal-700 border-teal-200'
];

const getManagerColor = (name) => {
  if (managerColorMap[name]) return managerColorMap[name];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  return dynamicColors[hash % dynamicColors.length];
};

// 마감보고에서 새로 찍는 사진은 판매일보뿐. 나머지 이름은 과거 보고서 사진 표시용
const REPORT_PHOTO_SLOTS = ['report'];
const photoNames = {
  riceBin: '쌀통',
  pot: '솥',
  desk: '매대 정면',
  report: '판매일보',
  key: '열쇠'
};

const inventoryTypeNames = {
  rice: '뻥쌀',
  tie: '빵끈',
  bag: '포장 비닐',
  corn: '옥수수',
  oil: '오일',
  sugar: '카라멜슈가'
};

const openManualItems = [
  { id: 1, title: 'POS 전원 켜기 + KFPOS 프로그램 켜기', icon: <Power className="text-gray-500"/> },
  { id: 2, title: '돈통 열쇠 찾아서 열기', icon: <Key className="text-gray-500"/> },
  { id: 3, title: '기계 전원 연결 및 히터 켜기', icon: <Thermometer className="text-gray-500"/> },
  { id: 4, title: '아크릴 보관함 내부 세척(물티슈)', icon: <Droplets className="text-gray-500"/> },
  { id: 5, title: '매대 및 뒤쪽 보관함 전체 에어건 청소', icon: <Wind className="text-gray-500"/> },
  { id: 6, title: '포장 비닐, 위생장갑, 빵끈 꺼내기', icon: <Package className="text-gray-500"/> },
  { id: 7, title: '쓰레기 봉투 및 로스뻥튀기 봉투 부착', icon: <Trash className="text-gray-500"/> },
  { id: 8, title: '모자, 앞치마, 위생마스크, 이어플러그, 장갑 착용', icon: <Shirt className="text-gray-500"/> },
  { id: 9, title: '사용할 쌀 재고 확인', icon: <Box className="text-gray-500"/> },
  { id: 10, title: '쌀 넣고 기계 작동시키기', icon: <Play className="text-gray-500"/> },
  { id: 11, title: '재고 가림막(보자기천) 제거하기', icon: <Layers className="text-gray-500"/> },
];

const closeManualItems = [
  { id: 1, title: '기계 청소 및 전원 종료', icon: <Wind className="text-gray-500"/> },
  { id: 2, title: '동결건조칩 재고 확인 후 보관 (창고 재고랑 안 섞이도록)', icon: <Package className="text-gray-500"/> },
  { id: 3, title: '사용된 뻥쌀 / 잔여 뻥쌀 KG 확인', icon: <Calculator className="text-gray-500"/> },
  { id: 4, title: '부족한 일회용품 확인', icon: <ShoppingCart className="text-gray-500"/> },
  { id: 5, title: 'POS 마감 진행 후 매출일지 작성', icon: <FileText className="text-gray-500"/> },
  { id: 6, title: '판매대 및 진열대 정리', icon: <Layers className="text-gray-500"/> },
  { id: 7, title: '사무실에 매출일지 제출', icon: <Upload className="text-gray-500"/> },
  { id: 8, title: '쓰레기 및 박스 정리', icon: <Trash className="text-gray-500"/> },
  { id: 9, title: '마감리포트 작성하기', icon: <PenLine className="text-gray-500"/> },
];

const getTodayString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return (new Date(now - offset)).toISOString().split('T')[0];
};

const formatTime = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: true });
};

// 쌀박스 선택을 위한 0.5단위 배열 생성 (0 ~ 20박스)
const riceBoxOptions = Array.from({ length: 41 }, (_, i) => i * 0.5);

const managerAvatars = {
  '정윤이': (
    <svg viewBox="0 0 44 52" xmlns="http://www.w3.org/2000/svg">
      <rect x="11" y="38" width="22" height="14" rx="6" fill="#FDA4AF"/>
      <rect x="18" y="33" width="8" height="6" fill="#FDE3C0"/>
      <ellipse cx="9" cy="26" rx="4.5" ry="7" fill="#1C1C1C"/>
      <ellipse cx="35" cy="26" rx="4.5" ry="7" fill="#1C1C1C"/>
      <circle cx="22" cy="24" r="13" fill="#FDE3C0"/>
      <path d="M7 19 Q7 4 22 4 Q37 4 37 19 Z" fill="#F472B6"/>
      <rect x="5" y="18" width="34" height="5" rx="2.5" fill="#DB2777"/>
      <circle cx="22" cy="5" r="2" fill="#DB2777"/>
      <circle cx="22" cy="26" r="11" fill="#FDE3C0"/>
      <ellipse cx="16.5" cy="24" rx="2.8" ry="3.2" fill="#2C1008"/>
      <ellipse cx="27.5" cy="24" rx="2.8" ry="3.2" fill="#2C1008"/>
      <circle cx="17.5" cy="22.5" r="1.1" fill="white"/>
      <circle cx="28.5" cy="22.5" r="1.1" fill="white"/>
      <ellipse cx="12" cy="27.5" rx="3" ry="2" fill="#FCA5A5" opacity="0.55"/>
      <ellipse cx="32" cy="27.5" rx="3" ry="2" fill="#FCA5A5" opacity="0.55"/>
      <path d="M17.5 30.5 Q22 34 26.5 30.5" stroke="#D05080" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </svg>
  ),
  '최윤미': (
    <svg viewBox="0 0 44 52" xmlns="http://www.w3.org/2000/svg">
      <rect x="11" y="38" width="22" height="14" rx="6" fill="#FCD34D"/>
      <rect x="18" y="33" width="8" height="6" fill="#FDE3C0"/>
      <ellipse cx="9" cy="26" rx="4.5" ry="7" fill="#92400E"/>
      <ellipse cx="35" cy="26" rx="4.5" ry="7" fill="#92400E"/>
      <circle cx="22" cy="24" r="13" fill="#FDE3C0"/>
      <path d="M7 19 Q7 4 22 4 Q37 4 37 19 Z" fill="#FBBF24"/>
      <rect x="5" y="18" width="34" height="5" rx="2.5" fill="#D97706"/>
      <circle cx="22" cy="5" r="2" fill="#D97706"/>
      <circle cx="22" cy="26" r="11" fill="#FDE3C0"/>
      <ellipse cx="16.5" cy="24" rx="2.8" ry="3.2" fill="#2C1008"/>
      <ellipse cx="27.5" cy="24" rx="2.8" ry="3.2" fill="#2C1008"/>
      <circle cx="17.5" cy="22.5" r="1.1" fill="white"/>
      <circle cx="28.5" cy="22.5" r="1.1" fill="white"/>
      <ellipse cx="12" cy="27.5" rx="3" ry="2" fill="#FCA5A5" opacity="0.55"/>
      <ellipse cx="32" cy="27.5" rx="3" ry="2" fill="#FCA5A5" opacity="0.55"/>
      <path d="M17.5 30.5 Q22 34 26.5 30.5" stroke="#D05080" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </svg>
  ),
  '김정희': (
    <svg viewBox="0 0 44 52" xmlns="http://www.w3.org/2000/svg">
      <rect x="11" y="38" width="22" height="14" rx="6" fill="#A5B4FC"/>
      <rect x="18" y="33" width="8" height="6" fill="#FFF4EE"/>
      <ellipse cx="9" cy="25" rx="4.5" ry="7" fill="#2A1A0A"/>
      <ellipse cx="35" cy="25" rx="4.5" ry="7" fill="#2A1A0A"/>
      <circle cx="22" cy="24" r="13" fill="#FFF4EE"/>
      <path d="M7 19 Q7 4 22 4 Q37 4 37 19 Z" fill="#5B8DD9"/>
      <rect x="5" y="18" width="34" height="5" rx="2.5" fill="#3A6DB5"/>
      <circle cx="22" cy="5" r="2" fill="#3A6DB5"/>
      <circle cx="22" cy="26" r="11" fill="#FFF4EE"/>
      <ellipse cx="16.5" cy="24" rx="2.5" ry="2.8" fill="#2C1008"/>
      <ellipse cx="27.5" cy="24" rx="2.5" ry="2.8" fill="#2C1008"/>
      <circle cx="17.5" cy="22.5" r="1" fill="white"/>
      <circle cx="28.5" cy="22.5" r="1" fill="white"/>
      <ellipse cx="12" cy="27.5" rx="2.8" ry="1.8" fill="#FCA5A5" opacity="0.5"/>
      <ellipse cx="32" cy="27.5" rx="2.8" ry="1.8" fill="#FCA5A5" opacity="0.5"/>
      <path d="M17.5 30.5 Q22 34 26.5 30.5" stroke="#D05080" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </svg>
  ),
  '장유미': (
    <svg viewBox="0 0 44 52" xmlns="http://www.w3.org/2000/svg">
      <rect x="11" y="38" width="22" height="14" rx="6" fill="#6EE7B7"/>
      <rect x="18" y="33" width="8" height="6" fill="#FDDCB5"/>
      <ellipse cx="9" cy="26" rx="4.5" ry="7" fill="#C084FC"/>
      <ellipse cx="35" cy="26" rx="4.5" ry="7" fill="#C084FC"/>
      <circle cx="22" cy="24" r="13" fill="#FDDCB5"/>
      <path d="M7 19 Q7 4 22 4 Q37 4 37 19 Z" fill="#A855F7"/>
      <rect x="5" y="18" width="34" height="5" rx="2.5" fill="#7E22CE"/>
      <circle cx="22" cy="5" r="2" fill="#7E22CE"/>
      <circle cx="22" cy="26" r="11" fill="#FDDCB5"/>
      <ellipse cx="16.5" cy="24" rx="3" ry="3.5" fill="#2C1008"/>
      <ellipse cx="27.5" cy="24" rx="3" ry="3.5" fill="#2C1008"/>
      <circle cx="17.5" cy="22" r="1.2" fill="white"/>
      <circle cx="28.5" cy="22" r="1.2" fill="white"/>
      <ellipse cx="11.5" cy="28" rx="3" ry="2" fill="#FCA5A5" opacity="0.6"/>
      <ellipse cx="32.5" cy="28" rx="3" ry="2" fill="#FCA5A5" opacity="0.6"/>
      <path d="M17 31 Q22 35 27 31" stroke="#D05080" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </svg>
  ),
  '황진웅': (
    <svg viewBox="0 0 44 52" xmlns="http://www.w3.org/2000/svg">
      <rect x="11" y="38" width="22" height="14" rx="6" fill="#60A5FA"/>
      <rect x="18" y="33" width="8" height="6" fill="#FDDCB5"/>
      <ellipse cx="9" cy="27" rx="4" ry="5" fill="#1C1C1C"/>
      <ellipse cx="35" cy="27" rx="4" ry="5" fill="#1C1C1C"/>
      <circle cx="22" cy="24" r="13" fill="#FDDCB5"/>
      <path d="M7 19 Q7 4 22 4 Q37 4 37 19 Z" fill="#374151"/>
      <rect x="5" y="18" width="34" height="5" rx="2.5" fill="#111827"/>
      <circle cx="22" cy="5" r="2" fill="#111827"/>
      <circle cx="22" cy="26" r="11" fill="#FDDCB5"/>
      <ellipse cx="16.5" cy="24" rx="3" ry="2.2" fill="#1A0A00"/>
      <ellipse cx="27.5" cy="24" rx="3" ry="2.2" fill="#1A0A00"/>
      <circle cx="17.5" cy="23" r="1" fill="white"/>
      <circle cx="28.5" cy="23" r="1" fill="white"/>
      <path d="M13.5 20 L20 19.5" stroke="#1C1C1C" strokeWidth="2" strokeLinecap="round"/>
      <path d="M24 19.5 L30.5 20" stroke="#1C1C1C" strokeWidth="2" strokeLinecap="round"/>
      <ellipse cx="12" cy="27.5" rx="2.5" ry="1.5" fill="#FCA5A5" opacity="0.3"/>
      <ellipse cx="32" cy="27.5" rx="2.5" ry="1.5" fill="#FCA5A5" opacity="0.3"/>
      <path d="M17.5 30 Q22 33 26.5 30" stroke="#A0522D" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </svg>
  ),
};

export default function App() {
  // --- States ---
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false); 
  const [reports, setReports] = useState([]);
  const [notices, setNotices] = useState([]);
  const [references, setReferences] = useState([]); 
  const [holidays, setHolidays] = useState([]);
  const [schedules, setSchedules] = useState({});
  const [dbManagers, setDbManagers] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hp_cheoin_mgr') || '[]'); } catch { return []; }
  });
  const [managersLoaded, setManagersLoaded] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hp_cheoin_mgr') || '[]').length > 0; } catch { return false; }
  });
  const [deletedDefaults, setDeletedDefaults] = useState([]);
  const [staticRrns, setStaticRrns] = useState({});
  const [editStaticRrnName, setEditStaticRrnName] = useState(null);
  const [staticRrnInput, setStaticRrnInput] = useState(''); 
  const [costs, setCosts] = useState([]);
  
  // 재고 관리 상태
  const [inventoryLogs, setInventoryLogs] = useState([]);
  const [adjustType, setAdjustType] = useState('rice');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustPrice, setAdjustPrice] = useState('');
  const [editLogId, setEditLogId] = useState(null);
  const [editLogData, setEditLogData] = useState(null);
  // 동결건조칩 재고 상태 (창고 + 방향별)
  const [chipStockWarehouse, setChipStockWarehouse] = useState({});
  const [chipStockSejong, setChipStockSejong] = useState({});
  const [chipStockPocheon, setChipStockPocheon] = useState({});
  const [chipRestockFlavor, setChipRestockFlavor] = useState(CHIP_FLAVORS[0]);
  const [chipRestockAmount, setChipRestockAmount] = useState('');
  const [chipTransferFrom, setChipTransferFrom] = useState('창고');
  const [chipTransferTo, setChipTransferTo] = useState('세종방향');
  const [chipTransferFlavor, setChipTransferFlavor] = useState(CHIP_FLAVORS[0]);
  const [chipTransferAmount, setChipTransferAmount] = useState('');
  const [chipSalesDate, setChipSalesDate] = useState(() => new Date(Date.now() + 9*3600*1000).toISOString().slice(0,10));
  const [chipSalesLog, setChipSalesLog] = useState(null);
  const [chipSalesLogLoading, setChipSalesLogLoading] = useState(false);
  const [chipSalesTotals, setChipSalesTotals] = useState(null); // 판매 랭킹용 누적 판매
  const [chipMovementLogDate, setChipMovementLogDate] = useState(() => new Date(Date.now() + 9*3600*1000).toISOString().slice(0,10));
  const [chipMovementLog, setChipMovementLog] = useState(null);
  const [chipMovementLogLoading, setChipMovementLogLoading] = useState(false);
  const [chipDeductLoc, setChipDeductLoc] = useState('창고');
  const [chipDeductFlavor, setChipDeductFlavor] = useState(CHIP_FLAVORS[0]);
  const [chipDeductAmount, setChipDeductAmount] = useState('');
  const [chipDeductReason, setChipDeductReason] = useState('잘못등록');

  const [view, setView] = useState('home'); 
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [adminPwd, setAdminPwd] = useState('');
  const [filterType, setFilterType] = useState('ALL'); 
  const [filterValue, setFilterValue] = useState('');
  const [expandedReportId, setExpandedReportId] = useState(null);
  const [adminViewMode, setAdminViewMode] = useState('calendar');
  const [reportSubTab, setReportSubTab] = useState('closure');
  const [calendarDate, setCalendarDate] = useState(new Date()); 
  const [editReportId, setEditReportId] = useState(null);
  const [editData, setEditData] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [alertMessage, setAlertMessage] = useState(''); 
  const [isUploading, setIsUploading] = useState(false); 
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [scheduleSelection, setScheduleSelection] = useState(null); 
  const [scheduleWage, setScheduleWage] = useState(''); 
  const [customScheduleWorker, setCustomScheduleWorker] = useState('');
  const [showManagerForm, setShowManagerForm] = useState(false);
  const [editManagerId, setEditManagerId] = useState(null);
  const [editManagerData, setEditManagerData] = useState({ phone: '', rrn: '', availableDays: [], notes: '', hourlyRate: '' });
  const [newManagerForm, setNewManagerForm] = useState({ name: '', gender: '여', phone: '', rrn: '', availableDays: [], notes: '', hourlyRate: '' });
  
  // 비용 관리 폼 상태
  const [costSelectionDate, setCostSelectionDate] = useState(null);
  const [costForm, setCostForm] = useState({ category: '재료', amount: '', description: '', account: '기업은행' });

  // 운영 참고사항 상태
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [editNoticeId, setEditNoticeId] = useState(null);
  const [editNoticeData, setEditNoticeData] = useState({ title: '', content: '' });
  const [expandedNoticeId, setExpandedNoticeId] = useState(null);
  const [showNoticeForm, setShowNoticeForm] = useState(false);

  // 출근 보고 상태
  const [attendanceForm, setAttendanceForm] = useState({ worker: '', location: '', photo: null, workStart: defaultWorkStart(getTodayString()), workEnd: '18:00', date: getTodayString() });
  const [attendanceSubmitting, setAttendanceSubmitting] = useState(false);
  const [attendanceSuccess, setAttendanceSuccess] = useState(false);

  // 근로계약서 뷰 상태
  const [contractViewType, setContractViewType] = useState('selection'); // 'selection'|'daily'|'term'
  const [dailyContractForm, setDailyContractForm] = useState({ worker: '', location: '', workStart: '', workEnd: '', date: getTodayString(), isTemp: false });
  const [dailyContractSig, setDailyContractSig] = useState('');
  const [showDailyContractPreview, setShowDailyContractPreview] = useState(false);
  const [dailyContractSaved, setDailyContractSaved] = useState(false);
  const [dailyContractSubmitting, setDailyContractSubmitting] = useState(false);
  const [termContractForm, setTermContractForm] = useState({ worker: '', contractStart: getTodayString(), contractEnd: '', hourlyRate: '' });
  const [termContractSig, setTermContractSig] = useState('');
  const [showTermContractPreview, setShowTermContractPreview] = useState(false);
  const [termContractSaved, setTermContractSaved] = useState(false);
  const [termContractSubmitting, setTermContractSubmitting] = useState(false);
  // 사인 캔버스 (계약서 공통)
  const [showAttendanceContract, setShowAttendanceContract] = useState(false);
  const [attendanceContractSaved, setAttendanceContractSaved] = useState(false);
  const [showDatePwd, setShowDatePwd] = useState(false);
  const [datePwdInput, setDatePwdInput] = useState('');
  const [datePwdVerified, setDatePwdVerified] = useState(false);
  const [datePwdError, setDatePwdError] = useState(false);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [standaloneContracts, setStandaloneContracts] = useState([]);
  const [formChecklist, setFormChecklist] = useState({ q3: null, q3Text: '' });
  const [pinVerified, setPinVerified] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [showContractModal, setShowContractModal] = useState(false);
  const [contractSigUrl, setContractSigUrl] = useState('');
  const [isDrawingSign, setIsDrawingSign] = useState(false);
  const signatureCanvasRef = useRef(null);
  const lastSignPos = useRef(null);
  const [photoPickSlot, setPhotoPickSlot] = useState(null);
  const photoCameraRef = useRef(null);
  const photoAlbumRef = useRef(null);
  const photoPickKeyRef = useRef(null);

  // 레퍼런스(사진) 폼용 상태
  const [refDirectionTab, setRefDirectionTab] = useState('상행선');
  const [editRefId, setEditRefId] = useState(null);
  const [editRefDesc, setEditRefDesc] = useState('');

  const [openChecks, setOpenChecks] = useState({});
  const [closeChecks, setCloseChecks] = useState({});

  const [formData, setFormData] = useState({
    location: '상행선',
    date: getTodayString(), 
    worker: '', // 기본값 비움
    customWorker: '',
    sales: { cash: '', card: '', finalPos: '' },
    workHours: '',
    workStart: '09:00',
    workEnd: '18:00',
    chipSales: { freeCount: '', taxCount: '' },
    teaSales: { count: '' },
    inventory: { 
      stockCount: '', 
      usedRice: '', 
      loss: '', 
      leftRice: '', 
      bagStatus: null,
      tieStatus: null,
      otherSupplies: ''
    },
    photos: { report: null },
    notes: '',
    waiting: { hadWaiting: null, lastNumber: '', missedTeams: '' }
  });

  // 활성화된 기본 매니저 (삭제되지 않은 매니저만 - 현재 빈 배열)
  const activeDefaults = useMemo(() => {
    return managerList.filter(m => !deletedDefaults.includes(m));
  }, [deletedDefaults]);

  // 통합 매니저 리스트 (활성 기본 + DB 추가)
  const allManagers = useMemo(() => {
    return [...new Set([...STATIC_WORKERS, ...activeDefaults, ...dbManagers.map(m => m.name)])];
  }, [activeDefaults, dbManagers]);

  // 작성자 자동 선택 제거 — 매번 명시적으로 선택해야 함 (BUG-03)

  // --- Authentication ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth Error:", err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (view !== 'manual_open') setOpenChecks({});
    if (view !== 'manual_close') setCloseChecks({});
  }, [view]);

  // --- Data Subscription (상시: 직원·관리자 공통 5개) ---
  useEffect(() => {
    if (!user) return;
    const managersRef = collection(db, 'artifacts', appId, 'public', 'data', 'managers');
    const noticesRef = collection(db, 'artifacts', appId, 'public', 'data', 'notices');
    const holidaysRef = collection(db, 'artifacts', appId, 'public', 'data', 'holidays');
    const attendanceRef = collection(db, 'artifacts', appId, 'public', 'data', 'attendance');
    const staticRrnsRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'staticRrns');

    const unsubManagers = onSnapshot(managersRef, (snapshot) => {
      const fetched = [];
      snapshot.forEach(doc => fetched.push({ id: doc.id, ...doc.data() }));
      setDbManagers(fetched);
      setManagersLoaded(true);
      const minCache = fetched.map(({ id, name, gender, availableDays, hourlyRate, notes }) => ({ id, name, gender, availableDays, hourlyRate, notes }));
      try { localStorage.setItem('hp_cheoin_mgr', JSON.stringify(minCache)); } catch {}
    }, (err) => console.error(err));

    const unsubNotices = onSnapshot(noticesRef, (snapshot) => {
      const fetched = [];
      snapshot.forEach((doc) => fetched.push({ id: doc.id, ...doc.data() }));
      fetched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setNotices(fetched);
    }, (err) => console.error(err));

    const unsubHolidays = onSnapshot(holidaysRef, (snapshot) => {
      const fetched = [];
      snapshot.forEach((doc) => fetched.push(doc.id));
      setHolidays(fetched);
    }, (err) => console.error(err));

    const unsubAttendance = onSnapshot(attendanceRef, (snapshot) => {
      const fetched = [];
      snapshot.forEach(doc => fetched.push({ id: doc.id, ...doc.data() }));
      setAttendanceRecords(fetched);
    }, (err) => console.error(err));

    const unsubStaticRrns = onSnapshot(staticRrnsRef, (docSnap) => {
      if (docSnap.exists()) setStaticRrns(docSnap.data());
      else setStaticRrns({});
    }, (err) => console.error(err));

    return () => { unsubManagers(); unsubNotices(); unsubHolidays(); unsubAttendance(); unsubStaticRrns(); };
  }, [user]);

  // 직원 화면: 최근 14일 보고서만 구독 (마감 제출 현황 표시·중복 제출 확인용)
  useEffect(() => {
    if (!user || isAdmin) return;
    const cutoff = new Date(Date.now() + 9*3600*1000 - 14*86400000).toISOString().slice(0, 10);
    const recentQ = query(collection(db, 'artifacts', appId, 'public', 'data', 'reports'), where('date', '>=', cutoff));
    return onSnapshot(recentQ, (snapshot) => {
      const fetched = [];
      snapshot.forEach((doc) => fetched.push({ id: doc.id, ...doc.data() }));
      fetched.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setReports(fetched);
    }, (err) => console.error(err));
  }, [user, isAdmin]);

  // --- Data Subscription (관리자 전용: isAdmin일 때만 10개 시작) ---
  useEffect(() => {
    if (!user || !isAdmin) return;
    const reportsRef = collection(db, 'artifacts', appId, 'public', 'data', 'reports');
    const refsRef = collection(db, 'artifacts', appId, 'public', 'data', 'references');
    const schedulesRef = collection(db, 'artifacts', appId, 'public', 'data', 'schedules');
    const inventoryLogsRef = collection(db, 'artifacts', appId, 'public', 'data', 'inventoryLogs');
    const settingsRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'managerSettings');
    const costsRef = collection(db, 'artifacts', appId, 'public', 'data', 'costs');
    const standaloneContractsRef = collection(db, 'artifacts', appId, 'public', 'data', 'standalone_contracts');

    const unsubReports = onSnapshot(reportsRef, (snapshot) => {
      const fetched = [];
      snapshot.forEach((doc) => fetched.push({ id: doc.id, ...doc.data() }));
      fetched.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setReports(fetched);
    }, (err) => console.error(err));

    const unsubRefs = onSnapshot(refsRef, (snapshot) => {
      const fetched = [];
      snapshot.forEach((doc) => fetched.push({ id: doc.id, ...doc.data() }));
      fetched.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setReferences(fetched);
    }, (err) => console.error(err));

    const unsubSchedules = onSnapshot(schedulesRef, (snapshot) => {
      const fetched = {};
      snapshot.forEach((doc) => {
        const data = doc.data();
        fetched[doc.id] = { manager: data.manager, wage: data.wage || 0 };
      });
      setSchedules(fetched);
    }, (err) => console.error(err));

    const unsubInventoryLogs = onSnapshot(inventoryLogsRef, (snapshot) => {
      const fetched = [];
      snapshot.forEach(doc => fetched.push({ id: doc.id, ...doc.data() }));
      fetched.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setInventoryLogs(fetched);
    }, (err) => console.error(err));

    const unsubSettings = onSnapshot(settingsRef, (docSnap) => {
      if (docSnap.exists()) setDeletedDefaults(docSnap.data().deletedDefaults || []);
    }, (err) => console.error(err));

    const unsubCosts = onSnapshot(costsRef, (snapshot) => {
      const fetched = [];
      snapshot.forEach(doc => fetched.push({ id: doc.id, ...doc.data() }));
      setCosts(fetched);
    }, (err) => console.error(err));

    const unsubStandaloneContracts = onSnapshot(standaloneContractsRef, (snapshot) => {
      setStandaloneContracts(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.error(err));

    const unsubChipWarehouse = onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'chipInventory', '창고'), (snap) => {
      setChipStockWarehouse(snap.exists() ? snap.data() : {});
    }, (err) => console.error(err));
    const unsubChipSejong = onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'chipInventory', '세종방향'), (snap) => {
      setChipStockSejong(snap.exists() ? snap.data() : {});
    }, (err) => console.error(err));
    const unsubChipPocheon = onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'chipInventory', '포천방향'), (snap) => {
      setChipStockPocheon(snap.exists() ? snap.data() : {});
    }, (err) => console.error(err));

    return () => { unsubReports(); unsubRefs(); unsubSchedules(); unsubInventoryLogs(); unsubSettings(); unsubCosts(); unsubStandaloneContracts(); unsubChipWarehouse(); unsubChipSejong(); unsubChipPocheon(); };
  }, [user, isAdmin]);

  // 관리자 전용: 칩 페이지 판매 기록(chipSalesLog) 누적 합계 → 판매 랭킹
  useEffect(() => {
    if (!user || !isAdmin) return;
    return onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'chipSalesLog'), (snap) => {
      const totals = Object.fromEntries(CHIP_FLAVORS.map(f => [f, { sejong: 0, pocheon: 0 }]));
      let first = null, last = null, days = 0;
      snap.forEach(d => {
        const data = d.data();
        let any = false;
        CHIP_FLAVORS.forEach(f => {
          const s = Number(data[`세종방향_${f}`]) || 0, p = Number(data[`포천방향_${f}`]) || 0;
          totals[f].sejong += s; totals[f].pocheon += p;
          if (s + p > 0) any = true;
        });
        if (any) { days++; if (!first || d.id < first) first = d.id; if (!last || d.id > last) last = d.id; }
      });
      setChipSalesTotals({ totals, first, last, days });
    }, (err) => console.error(err));
  }, [user, isAdmin]);

  // --- Handlers ---
  const handleWaitingToggle = (val) => {
    setFormData(prev => ({
      ...prev,
      waiting: { ...prev.waiting, hadWaiting: val }
    }));
  };

  const handlePhotoChange = (key, e) => {
    const file = e.target.files[0];
    if (!file) return;

    // 용량 제한 20MB
    if (file.size > 20 * 1024 * 1024) {
      setAlertMessage("사진 첨부 용량 제한은 20MB 입니다.");
      e.target.value = null;
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 1000; 
        let w = img.width; let h = img.height;
        if (w > h) { if (w > MAX) { h *= MAX / w; w = MAX; } }
        else { if (h > MAX) { w *= MAX / h; h = MAX; } }
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        setFormData(p => ({ ...p, photos: { ...p.photos, [key]: canvas.toDataURL('image/jpeg', 0.6) } }));
        setIsUploading(false);
      };
    };
  };

  const handleAttendancePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsUploading(true);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (ev) => {
      const img = new Image();
      img.src = ev.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 1000;
        let w = img.width, h = img.height;
        if (w > h) { if (w > MAX) { h *= MAX/w; w = MAX; } } else { if (h > MAX) { w *= MAX/h; h = MAX; } }
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        setAttendanceForm(p => ({ ...p, photo: canvas.toDataURL('image/jpeg', 0.7) }));
        setIsUploading(false);
      };
    };
  };

  const submitDailyContract = async () => {
    if (!dailyContractForm.worker || !dailyContractSig || !user) return;
    setDailyContractSubmitting(true);
    try {
      const mp = dbManagers.find(m => m.name === dailyContractForm.worker);
      const workerRrn = mp?.rrn || staticRrns[dailyContractForm.worker] || '';
      const ref = collection(db, 'artifacts', appId, 'public', 'data', 'standalone_contracts');
      await addDoc(ref, {
        type: 'daily',
        site: 'cheoin',
        worker: dailyContractForm.worker,
        phone: mp?.phone || '',
        rrn: workerRrn,
        hourlyRate: mp?.hourlyRate || HOURLY_RATE,
        date: dailyContractForm.date,
        location: dailyContractForm.location,
        workStart: dailyContractForm.workStart,
        workEnd: dailyContractForm.workEnd,
        isTemp: dailyContractForm.isTemp,
        contractSig: dailyContractSig,
        timestamp: new Date().toISOString(),
      });
      setDailyContractSaved(true);
    } catch (e) { console.error(e); alert('저장 실패: ' + e.message); }
    finally { setDailyContractSubmitting(false); }
  };

  const submitTermContract = async () => {
    if (!termContractForm.worker || !termContractForm.contractStart || !termContractSig || !user) return;
    setTermContractSubmitting(true);
    try {
      const mp = dbManagers.find(m => m.name === termContractForm.worker);
      const workerRrn = mp?.rrn || staticRrns[termContractForm.worker] || '';
      const ref = collection(db, 'artifacts', appId, 'public', 'data', 'standalone_contracts');
      await addDoc(ref, {
        type: 'term',
        site: 'cheoin',
        worker: termContractForm.worker,
        phone: mp?.phone || '',
        rrn: workerRrn,
        contractStart: termContractForm.contractStart,
        contractEnd: oneYearLater(termContractForm.contractStart),
        hourlyRate: Number(termContractForm.hourlyRate) || HOURLY_RATE,
        sigDate: getTodayString(),
        contractSig: termContractSig,
        timestamp: new Date().toISOString(),
      });
      setTermContractSaved(true);
    } catch (e) { console.error(e); alert('저장 실패: ' + e.message); }
    finally { setTermContractSubmitting(false); }
  };

  const submitAttendance = async () => {
    if (!attendanceForm.worker || !attendanceForm.location || !attendanceForm.photo || !user) return;
    const dupAttendance = attendanceRecords.find(r => r.date === attendanceForm.date && r.worker === attendanceForm.worker && r.location === attendanceForm.location);
    if (dupAttendance) return setAlertMessage(`${attendanceForm.worker}님의 ${attendanceForm.date} ${attendanceForm.location} 출근보고가 이미 제출되어 있습니다.`);
    setAttendanceSubmitting(true);
    try {
      const managerProfile = dbManagers.find(m => m.name === attendanceForm.worker);
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'attendance'), {
        worker: attendanceForm.worker,
        location: attendanceForm.location,
        photo: attendanceForm.photo,
        date: attendanceForm.date,
        workStart: attendanceForm.workStart,
        workEnd: attendanceForm.workEnd,
        hourlyRate: managerProfile?.hourlyRate || HOURLY_RATE,
        phone: managerProfile?.phone || '',
        rrn: managerProfile?.rrn || staticRrns[attendanceForm.worker] || '',
        contractSig: attendanceForm.contractSig || '',
        timestamp: new Date().toISOString(),
      });
      setAttendanceSuccess(true);
      emailjs.send('service_3hm9tyd', 'template_pshiyti', {
        site_name: '처인휴게소 [출근보고]',
        date: attendanceForm.date,
        worker: attendanceForm.worker,
        location: attendanceForm.location,
        total_sales: '출근 보고 제출',
        cash: '-',
        card: '-',
        submitted_at: new Date().toLocaleString('ko-KR'),
      }, '5LZF6iDTPGpBDiW9y').catch(() => {});
    } catch(e) { setAlertMessage('제출 실패: ' + e.message); }
    finally { setAttendanceSubmitting(false); }
  };

  const getSignPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    return { x: src.clientX - rect.left, y: src.clientY - rect.top };
  };
  const startSign = (e) => {
    e.preventDefault();
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    setIsDrawingSign(true);
    const pos = getSignPos(e, canvas);
    lastSignPos.current = pos;
    const ctx = canvas.getContext('2d');
    ctx.beginPath(); ctx.arc(pos.x, pos.y, 1.5, 0, Math.PI*2);
    ctx.fillStyle='#111'; ctx.fill();
  };
  const drawSign = (e) => {
    e.preventDefault();
    if (!isDrawingSign) return;
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const pos = getSignPos(e, canvas);
    const ctx = canvas.getContext('2d');
    ctx.beginPath(); ctx.moveTo(lastSignPos.current.x, lastSignPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle='#111'; ctx.lineWidth=2; ctx.lineCap='round'; ctx.stroke();
    lastSignPos.current = pos;
  };
  const endSign = () => {
    setIsDrawingSign(false);
    lastSignPos.current = null;
    const canvas = signatureCanvasRef.current;
    if (canvas) setContractSigUrl(canvas.toDataURL());
  };
  const clearSign = () => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    setContractSigUrl('');
  };
  const openContractModal = () => {
    setContractSigUrl('');
    setShowContractModal(true);
    setTimeout(() => {
      const canvas = signatureCanvasRef.current;
      if (canvas) canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    }, 50);
  };

  const submitReport = async () => {
    if (holidays.includes(formData.date)) {
      return setAlertMessage("해당 일자는 휴무일로 설정되어 리포트를 제출할 수 없습니다.");
    }
    if (!formData.sales.cash || !formData.sales.card) return setAlertMessage("현금/카드 매출을 모두 입력해 주세요.");
    if (!formData.worker) return setAlertMessage("담당 매니저를 선택하거나 입력해 주세요.");
    const duplicate = reports.find(r => r.date === formData.date && r.location === formData.location);
    if (duplicate) return setAlertMessage(`${formData.date} ${formData.location} 마감보고가 이미 제출되어 있습니다.\n관리자 화면에서 기존 보고서를 수정해 주세요.`);
    
    if (!user) return setAlertMessage("인증 중입니다. 잠시만 기다려 주세요.");
    setIsSubmitting(true);
    
    const cashVal = Number(parseComma(formData.sales.cash)) || 0;
    const cardVal = Number(parseComma(formData.sales.card)) || 0;
    const finalPosVal = Number(parseComma(formData.sales.finalPos)) || 0;
    const total = cashVal + cardVal;
    const finalWorker = formData.worker;

    try {
      const docId = Date.now().toString();
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'reports', docId);

      // 사진을 Firebase Storage에 업로드하고 downloadURL만 저장 (BUG-07)
      const uploadedPhotos = {};
      for (const [slot, dataUrl] of Object.entries(formData.photos || {})) {
        if (!dataUrl || !dataUrl.startsWith('data:')) { uploadedPhotos[slot] = dataUrl; continue; }
        const sRef = storageRef(storage, `reports/${docId}/${slot}.jpg`);
        await uploadString(sRef, dataUrl, 'data_url');
        uploadedPhotos[slot] = await getDownloadURL(sRef);
      }

      const { photos: _photos, ...formDataCore } = formData;
      const _chipAmt = ((Number(formData.chipSales?.freeCount)||0)+(Number(formData.chipSales?.taxCount)||0)) * CHIP_UNIT_PRICE;
      const _teaAmt = (Number(formData.teaSales?.count)||0) * TEA_UNIT_PRICE;
      const popBags = popBagsFrom(total, _chipAmt, _teaAmt);
      const teaCups = Number(formData.teaSales?.count) || 0;
      await setDoc(docRef, {
        ...formDataCore,
        photos: uploadedPhotos,
        worker: finalWorker,
        sales: { cash: cashVal, card: cardVal, finalPos: finalPosVal },
        chipSales: (() => {
          const freeCount = Number(formData.chipSales?.freeCount) || 0;
          const taxCount = Number(formData.chipSales?.taxCount) || 0;
          return { freeCount, taxCount, freeAmount: freeCount * CHIP_UNIT_PRICE, taxAmount: taxCount * CHIP_UNIT_PRICE };
        })(),
        teaSales: (() => {
          const count = Number(formData.teaSales?.count) || 0;
          return { count, amount: count * TEA_UNIT_PRICE };
        })(),
        totalSales: total,
        popBags,
        teaCups,
        checklist: formChecklist,
        timestamp: new Date().toISOString()
      });
      // 저장 확인: Firestore에 실제로 기록됐는지 검증
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        throw new Error('저장 확인 실패 — 다시 시도해 주세요.');
      }
      // 뻥튀기 봉지 수만큼 비닐·빵끈 자산 차감
      const assetDir = assetDirFor(formData.location);
      if (assetDir && popBags > 0) {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'assetInventory', assetDir),
          { '비닐': increment(-popBags), '빵끈': increment(-popBags) }, { merge: true });
        await logAsset(assetDir, '비닐', -popBags, '마감보고 차감', docId);
        await logAsset(assetDir, '빵끈', -popBags, '마감보고 차감', docId);
      }
      // 쌍화차 1잔당 쌍화분말 2개·단열종이컵 1개·뚜껑 1개 자산 차감
      if (assetDir && teaCups > 0) {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'assetInventory', assetDir),
          { '쌍화분말': increment(-2*teaCups), '단열종이컵(10oz)': increment(-teaCups), '뚜껑': increment(-teaCups) }, { merge: true });
        await logAsset(assetDir, '쌍화분말', -2*teaCups, '마감보고 차감', docId);
        await logAsset(assetDir, '단열종이컵(10oz)', -teaCups, '마감보고 차감', docId);
        await logAsset(assetDir, '뚜껑', -teaCups, '마감보고 차감', docId);
      }
      setShowSubmitModal(true);
      const cashPct = total > 0 ? ((cashVal / total) * 100).toFixed(1) : '0.0';
      const cardPct = total > 0 ? ((cardVal / total) * 100).toFixed(1) : '0.0';
      const mFree = Number(formData.chipSales?.freeCount) || 0;
      const mTax = Number(formData.chipSales?.taxCount) || 0;
      const mTea = Number(formData.teaSales?.count) || 0;
      const mChipAmt = (mFree + mTax) * CHIP_UNIT_PRICE, mTeaAmt = mTea * TEA_UNIT_PRICE;
      // EmailJS 템플릿에 새 변수를 넣지 않아도 보이도록 총매출 줄 뒤에 붙인다
      const salesDetail = ` (동결건조칩 면세 ${mFree}개·과세 ${mTax}개 ${mChipAmt.toLocaleString()}원 / 쌍화차 ${mTea}개 ${mTeaAmt.toLocaleString()}원 / 뻥튀기 순매출 ${(total - mChipAmt - mTeaAmt).toLocaleString()}원)`;
      emailjs.send('service_3hm9tyd', 'template_7woxmri', {
        site_name: '처인휴게소',
        date: formData.date,
        worker: finalWorker,
        location: formData.location,
        total_sales: total.toLocaleString() + salesDetail,
        chip_sales: `면세 ${mFree}개 · 과세 ${mTax}개 · ${mChipAmt.toLocaleString()}원`,
        tea_sales: `${mTea}개 · ${mTeaAmt.toLocaleString()}원`,
        cash: `${cashVal.toLocaleString()} (${cashPct}%)`,
        card: `${cardVal.toLocaleString()} (${cardPct}%)`,
        work_hours: workCalc ? `${workCalc.paidHours % 1 === 0 ? workCalc.paidHours : workCalc.paidHours.toFixed(1)}시간 (${workCalc.totalHours % 1 === 0 ? workCalc.totalHours : workCalc.totalHours.toFixed(1)}시간 - 휴게${workCalc.breakHours * 60}분)` : '미입력',
        daily_pay: workCalc ? `${workCalc.dailyPay.toLocaleString()}원` : '미입력',
        submitted_at: new Date().toLocaleString('ko-KR'),
      }, '5LZF6iDTPGpBDiW9y').catch(err => {
        console.error('[EmailJS 오류]', err);
        setAlertMessage('보고서는 정상 제출되었습니다.\n\n⚠️ 이메일 발송 실패: ' + (err?.text || err?.message || String(err)));
      });
    } catch (e) { setAlertMessage("제출 실패: " + e.message); } finally { setIsSubmitting(false); }
  };

  const saveNotice = async () => {
    if (!noticeTitle.trim() || !user) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'notices'), {
        title: noticeTitle.trim(),
        content: noticeContent.trim(),
        createdAt: new Date().toISOString(),
      });
      setNoticeTitle('');
      setNoticeContent('');
      setAlertMessage("운영 참고사항이 등록되었습니다.");
    } catch (e) { setAlertMessage("등록 실패: " + e.message); }
  };

  const saveNoticeEdit = async () => {
    if (!editNoticeData.title.trim() || !editNoticeId || !user) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'notices', editNoticeId),
        { title: editNoticeData.title.trim(), content: editNoticeData.content.trim() }, { merge: true });
      setEditNoticeId(null);
      setEditNoticeData({ title: '', content: '' });
    } catch (e) { setAlertMessage("수정 실패: " + e.message); }
  };

  const toggleHoliday = async (dateStr) => {
    if (!user) return;
    try {
      if (holidays.includes(dateStr)) {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'holidays', dateStr));
      } else {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'holidays', dateStr), { isHoliday: true });
      }
    } catch (e) { setAlertMessage("휴무 설정 오류: " + e.message); }
  };

  const assignWorkerToSchedule = async (manager) => {
    if (!user || !scheduleSelection) return;
    const { date, location } = scheduleSelection;
    const docId = `${date}_${location}`;
    const finalManager = manager;
    const wage = Number(parseComma(scheduleWage)) || 0;

    try {
      if (manager === 'CLEAR') {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'schedules', docId));
      } else {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'schedules', docId), { manager: finalManager, wage: wage });
      }
      setScheduleSelection(null);
      setScheduleWage('');
    } catch (e) { setAlertMessage("배정 실패: " + e.message); }
  };

  const executeDelete = async () => {
    if (!user || !deleteConfirmId) return;
    try {
      let col = 'reports';
      const id = typeof deleteConfirmId === 'object' ? deleteConfirmId.id : deleteConfirmId;
      if (typeof deleteConfirmId === 'object' && deleteConfirmId.col) {
         col = deleteConfirmId.col;
      } else {
         if (view === 'notices') col = 'notices';
         if (view === 'reference') col = 'references';
         if (adminViewMode === 'inventory' && view === 'admin') col = 'inventoryLogs';
         if (adminViewMode === 'cost' && view === 'admin') col = 'costs';
      }

      // 마감보고 삭제 시 차감됐던 비닐·빵끈 복원 (popBags 있는 보고서만)
      if (col === 'reports') {
        const rep = reports.find(r => r.id === id);
        const assetDir = rep ? assetDirFor(rep.location) : null;
        if (assetDir && rep.popBags > 0) {
          await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'assetInventory', assetDir),
            { '비닐': increment(rep.popBags), '빵끈': increment(rep.popBags) }, { merge: true });
          await logAsset(assetDir, '비닐', rep.popBags, '보고서 삭제 복원', id);
          await logAsset(assetDir, '빵끈', rep.popBags, '보고서 삭제 복원', id);
        }
        if (assetDir && rep.teaCups > 0) {
          await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'assetInventory', assetDir),
            { '쌍화분말': increment(2*rep.teaCups), '단열종이컵(10oz)': increment(rep.teaCups), '뚜껑': increment(rep.teaCups) }, { merge: true });
          await logAsset(assetDir, '쌍화분말', 2*rep.teaCups, '보고서 삭제 복원', id);
          await logAsset(assetDir, '단열종이컵(10oz)', rep.teaCups, '보고서 삭제 복원', id);
          await logAsset(assetDir, '뚜껑', rep.teaCups, '보고서 삭제 복원', id);
        }
      }
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', col, id));
      setDeleteConfirmId(null);
    } catch (e) { setAlertMessage("삭제 오류: " + e.message); }
  };

  // 출근보고 계약서 출력용: 기록에 연락처·주민번호가 없으면 현재 근무자 프로필로 채운다
  const withWorkerInfo = (a) => {
    const mp = dbManagers.find(m => m.name === a.worker);
    return { ...a, phone: a.phone || mp?.phone || '', rrn: a.rrn || mp?.rrn || staticRrns[a.worker] || '' };
  };

  const startEdit = (report) => {
    setEditReportId(report.id);
    // 칩·쌍화차 개수는 임시 필드(_edit*)로 편집하고, 바뀐 경우에만 저장 시 반영한다
    const chip = getReportChip(report), tea = getReportTea(report);
    const counts = {
      _editChipFree: chip ? String(Math.round(chip.free.count)) : '',
      _editChipTax: chip ? String(Math.round(chip.tax.count)) : '',
      _editTea: tea.recorded ? String(tea.count) : '',
    };
    setEditData({ ...report, ...counts, _editInit: counts });
  };

  const saveEdit = async () => {
    if (!user || !editData) return;
    const cashVal = Number(parseComma(editData.sales?.cash)) || 0;
    const cardVal = Number(parseComma(editData.sales?.card)) || 0;
    const finalPosVal = Number(parseComma(editData.sales?.finalPos)) || 0;
    const total = cashVal + cardVal;
    
    const id = editData.id;
    const updated = { 
       ...editData, 
       sales: { ...(editData.sales || {}), cash: cashVal, card: cardVal, finalPos: finalPosVal }, 
       totalSales: total,
       inventory: { ...(editData.inventory || {}) }
    };
    delete updated.id;
    const { _editChipFree, _editChipTax, _editTea, _editInit = {} } = editData;
    ['_editChipFree', '_editChipTax', '_editTea', '_editInit'].forEach(k => delete updated[k]);
    if (_editChipFree !== _editInit._editChipFree || _editChipTax !== _editInit._editChipTax) {
      const freeCount = Number(_editChipFree) || 0, taxCount = Number(_editChipTax) || 0;
      updated.chipSales = { freeCount, taxCount, freeAmount: freeCount * CHIP_UNIT_PRICE, taxAmount: taxCount * CHIP_UNIT_PRICE };
    }
    if (_editTea !== _editInit._editTea) {
      const count = Number(_editTea) || 0;
      updated.teaSales = { count, amount: count * TEA_UNIT_PRICE };
    }
    // 뻥튀기 봉지 수 변화만큼 비닐·빵끈 자산 보정
    const _oldChip = ((Number(editData.chipSales?.freeCount)||0)+(Number(editData.chipSales?.taxCount)||0)) * CHIP_UNIT_PRICE;
    const _oldTea = (Number(editData.teaSales?.count)||0) * TEA_UNIT_PRICE;
    const _newChip = ((Number(updated.chipSales?.freeCount)||0)+(Number(updated.chipSales?.taxCount)||0)) * CHIP_UNIT_PRICE;
    const _newTea = (Number(updated.teaSales?.count)||0) * TEA_UNIT_PRICE;
    const oldBags = editData.popBags ?? null; // 과거 보고서(popBags 없음)는 차감된 적 없어 보정 안 함
    const newBags = popBagsFrom(total, _newChip, _newTea);
    if (oldBags !== null) updated.popBags = newBags; else delete updated.popBags;
    const oldTeaCups = editData.teaCups ?? null; // 과거 보고서(teaCups 없음)는 차감된 적 없어 보정 안 함
    const newTeaCups = Number(updated.teaSales?.count) || 0;
    if (oldTeaCups !== null) updated.teaCups = newTeaCups; else delete updated.teaCups;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'reports', id), updated, { merge: true });
      const assetDir = assetDirFor(updated.location);
      const diff = oldBags === null ? 0 : newBags - oldBags;
      if (assetDir && diff !== 0) {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'assetInventory', assetDir),
          { '비닐': increment(-diff), '빵끈': increment(-diff) }, { merge: true });
        await logAsset(assetDir, '비닐', -diff, '보고서 수정 보정', id);
        await logAsset(assetDir, '빵끈', -diff, '보고서 수정 보정', id);
      }
      const teaDiff = oldTeaCups === null ? 0 : newTeaCups - oldTeaCups;
      if (assetDir && teaDiff !== 0) {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'assetInventory', assetDir),
          { '쌍화분말': increment(-2*teaDiff), '단열종이컵(10oz)': increment(-teaDiff), '뚜껑': increment(-teaDiff) }, { merge: true });
        await logAsset(assetDir, '쌍화분말', -2*teaDiff, '보고서 수정 보정', id);
        await logAsset(assetDir, '단열종이컵(10oz)', -teaDiff, '보고서 수정 보정', id);
        await logAsset(assetDir, '뚜껑', -teaDiff, '보고서 수정 보정', id);
      }
      setEditReportId(null);
      setEditData(null);
      setAlertMessage("리포트가 성공적으로 수정되었습니다.");
    } catch (e) { setAlertMessage("저장 오류: " + e.message); }
  };

  const toggleOpenManualCheck = (id) => setOpenChecks(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleCloseManualCheck = (id) => setCloseChecks(prev => ({ ...prev, [id]: !prev[id] }));

  // --- Reference Photo Handlers ---
  const handleRefUpload = (e) => {
    if(!user) return;
    const file = e.target.files[0];
    if(file) {
      if (file.size > 20 * 1024 * 1024) {
        setAlertMessage("사진 첨부 용량 제한은 20MB 입니다.");
        e.target.value = null;
        return;
      }
      setIsUploading(true);
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const max = 1000;
          if (width > height) {
            if (width > max) { height *= max / width; width = max; }
          } else {
            if (height > max) { width *= max / height; height = max; }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const base64Img = canvas.toDataURL('image/jpeg', 0.7);
          try {
            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'references'), {
              direction: refDirectionTab,
              imageUrl: base64Img,
              description: '',
              timestamp: new Date().toISOString()
            });
          } catch (err) { setAlertMessage("업로드 실패: " + err.message); }
          setIsUploading(false);
          e.target.value = null;
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const saveReferenceEdit = async () => {
    if(!user || !editRefId) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'references', editRefId), {
        description: editRefDesc
      }, { merge: true });
      setEditRefId(null);
      setEditRefDesc('');
    } catch (err) { setAlertMessage(err.message); }
  };

  // --- Custom Manager Handlers ---
  const handleSaveStaticRrn = async (name, rrn) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'staticRrns'), { [name]: rrn.trim() }, { merge: true });
      setEditStaticRrnName(null);
      setStaticRrnInput('');
    } catch (e) { setAlertMessage("주민번호 저장 실패: " + e.message); }
  };

  const handleAddManager = async () => {
    if (!newManagerForm.name.trim() || !user) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'managers'), {
        name: newManagerForm.name.trim(),
        gender: newManagerForm.gender,
        phone: newManagerForm.phone.trim(),
        rrn: newManagerForm.rrn.trim(),
        availableDays: newManagerForm.availableDays,
        notes: newManagerForm.notes.trim(),
        hourlyRate: Number(String(newManagerForm.hourlyRate).replace(/,/g, '')) || 0,
        timestamp: serverTimestamp(),
      });
      setNewManagerForm({ name: '', gender: '여', phone: '', rrn: '', availableDays: [], notes: '', hourlyRate: '' });
      setShowManagerForm(false);
    } catch (e) { setAlertMessage("추가 실패: " + e.message); }
  };

  const handleRemoveManager = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'managers', id));
    } catch (e) { setAlertMessage("삭제 실패: " + e.message); }
  };

  const handleUpdateManager = async () => {
    if (!user || !editManagerId) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'managers', editManagerId), {
        phone: editManagerData.phone.trim(),
        rrn: editManagerData.rrn.trim(),
        availableDays: editManagerData.availableDays,
        notes: editManagerData.notes.trim(),
        hourlyRate: Number(String(editManagerData.hourlyRate).replace(/,/g, '')) || 0,
      }, { merge: true });
      setEditManagerId(null);
    } catch (e) { setAlertMessage("수정 실패: " + e.message); }
  };

  const handleRemoveDefaultManager = async (name) => {
    if (!user) return;
    try {
      const newDeleted = [...deletedDefaults, name];
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'managerSettings'), { deletedDefaults: newDeleted }, { merge: true });
    } catch (e) { setAlertMessage("기본 매니저 삭제 실패: " + e.message); }
  };

  // --- Inventory Adjust Handler (Log Based) ---
  const handleAdjustInventory = async (isAdd) => {
    if (!user || !adjustAmount) return;
    const amount = Number(adjustAmount);
    const price = Number(parseComma(adjustPrice)) || 0;

    if (isNaN(amount) || amount <= 0) return setAlertMessage("올바른 수량을 입력하세요.");

    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'inventoryLogs'), {
        type: adjustType,
        action: isAdd ? 'add' : 'remove',
        amount: amount,
        price: price,
        date: getTodayString(),
        timestamp: new Date().toISOString()
      });
      setAdjustAmount('');
      setAdjustPrice('');
      setAlertMessage(`성공적으로 재고가 ${isAdd ? '입고' : '출고'} 기록되었습니다.`);
    } catch (e) {
      setAlertMessage("재고 반영 실패: " + e.message);
    }
  };

  const logChipMovement = async (from, to, flavor, qty) => {
    const kstDate = new Date(Date.now() + 9*3600*1000).toISOString().slice(0,10);
    const kstTs = new Date(Date.now() + 9*3600*1000).toISOString().slice(0,19).replace('T',' ');
    await setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'chipMovementLog', kstDate),
      { entries: arrayUnion({ ts: kstTs, from, to, flavor, qty }) },
      { merge: true }
    );
  };

  const handleChipRestock = async () => {
    if (!user || !chipRestockAmount) return;
    const amount = Number(chipRestockAmount);
    if (isNaN(amount) || amount <= 0) return setAlertMessage("올바른 수량을 입력하세요.");
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'chipInventory', '창고'), { [chipRestockFlavor]: increment(amount) }, { merge: true });
      await logChipMovement('외부입고', '창고', chipRestockFlavor, amount);
      setChipRestockAmount('');
      setAlertMessage(`[창고] ${chipRestockFlavor} ${amount}개 입고 완료!`);
    } catch (e) {
      setAlertMessage("재고 반영 실패: " + e.message);
    }
  };

  const handleChipTransfer = async () => {
    if (!user || !chipTransferAmount) return;
    const amount = Number(chipTransferAmount);
    if (isNaN(amount) || amount <= 0) return setAlertMessage("올바른 수량을 입력하세요.");
    if (chipTransferFrom === chipTransferTo) return setAlertMessage("출발지와 도착지가 같습니다.");
    const fromRef = doc(db, 'artifacts', appId, 'public', 'data', 'chipInventory', chipTransferFrom);
    const toRef   = doc(db, 'artifacts', appId, 'public', 'data', 'chipInventory', chipTransferTo);
    try {
      await runTransaction(db, async (tx) => {
        const fromSnap = await tx.get(fromRef);
        const avail = Number(fromSnap.data()?.[chipTransferFlavor]) || 0;
        if (amount > avail) throw new Error(`재고 부족: ${chipTransferFrom} ${chipTransferFlavor} ${avail}개`);
        tx.set(fromRef, { [chipTransferFlavor]: increment(-amount) }, { merge: true });
        tx.set(toRef,   { [chipTransferFlavor]: increment(+amount) }, { merge: true });
      });
      await logChipMovement(chipTransferFrom, chipTransferTo, chipTransferFlavor, amount);
      setChipTransferAmount('');
      setAlertMessage(`[${chipTransferFrom}→${chipTransferTo}] ${chipTransferFlavor} ${amount}개 이동 완료!`);
    } catch (e) {
      setAlertMessage("재고 이동 실패: " + e.message);
    }
  };

  const fetchChipMovementLog = async (date) => {
    if (!user) return;
    setChipMovementLogLoading(true);
    try {
      const snap = await getDoc(doc(db, 'artifacts', appId, 'public', 'data', 'chipMovementLog', date));
      setChipMovementLog(snap.exists() ? (snap.data().entries || []) : []);
    } catch (e) {
      setChipMovementLog([]);
    } finally {
      setChipMovementLogLoading(false);
    }
  };

  const handleChipDeduct = async () => {
    if (!user || !chipDeductAmount) return;
    const amount = Number(chipDeductAmount);
    if (isNaN(amount) || amount <= 0) return setAlertMessage("올바른 수량을 입력하세요.");
    const locRef = doc(db, 'artifacts', appId, 'public', 'data', 'chipInventory', chipDeductLoc);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(locRef);
        const avail = Number(snap.data()?.[chipDeductFlavor]) || 0;
        if (amount > avail) throw new Error(`재고 부족: ${chipDeductLoc} ${chipDeductFlavor} ${avail}개`);
        tx.set(locRef, { [chipDeductFlavor]: increment(-amount) }, { merge: true });
      });
      await logChipMovement(chipDeductLoc, `차감(${chipDeductReason})`, chipDeductFlavor, amount);
      setChipDeductAmount('');
      setAlertMessage(`[${chipDeductLoc}] ${chipDeductFlavor} ${amount}개 차감 완료 (${chipDeductReason})`);
    } catch (e) {
      setAlertMessage("재고 차감 실패: " + e.message);
    }
  };

  const fetchChipSalesLog = async (date) => {
    if (!user) return;
    setChipSalesLogLoading(true);
    try {
      const snap = await getDoc(doc(db, 'artifacts', appId, 'public', 'data', 'chipSalesLog', date));
      setChipSalesLog(snap.exists() ? snap.data() : {});
    } catch (e) {
      setChipSalesLog({});
    } finally {
      setChipSalesLogLoading(false);
    }
  };

  const startEditLog = (log) => {
    setEditLogId(log.id);
    setEditLogData({ ...log, priceStr: formatComma(log.price || 0) });
  };

  const saveLogEdit = async () => {
    if (!user || !editLogData) return;
    const price = Number(parseComma(editLogData.priceStr)) || 0;
    const amount = Number(editLogData.amount) || 0;
    
    if (isNaN(amount) || amount <= 0) return setAlertMessage("올바른 수량을 입력하세요.");

    const updated = { ...editLogData, amount, price };
    delete updated.priceStr;
    delete updated.id;

    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'inventoryLogs', editLogId), updated);
      setEditLogId(null);
      setEditLogData(null);
      setAlertMessage("기록이 성공적으로 수정되었습니다.");
    } catch (e) {
      setAlertMessage("수정 오류: " + e.message);
    }
  };

  // --- Cost Handler ---
  const handleAddCost = async () => {
    if (!costForm.amount || !costForm.description || !user) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'costs'), {
        date: costSelectionDate,
        category: costForm.category,
        amount: Number(parseComma(costForm.amount)),
        description: costForm.description,
        account: costForm.account || '기업은행', // 새로 추가된 계좌정보
        timestamp: new Date().toISOString()
      });
      setCostForm({ category: '재료', amount: '', description: '', account: '기업은행' });
    } catch(e) { setAlertMessage("비용 등록 실패: " + e.message); }
  };

  // --- Statistics & Inventory Calculations ---
  const inventoryTotals = useMemo(() => {
    let rice = 0, tie = 0, bag = 0, totalSpent = 0;
    let riceSpent = 0, tieSpent = 0, bagSpent = 0;
    let corn = 0, oil = 0, sugar = 0;
    let cornSpent = 0, oilSpent = 0, sugarSpent = 0;

    inventoryLogs.forEach(log => {
      const mult = log.action === 'add' ? 1 : -1;
      if (log.type === 'rice') rice += log.amount * mult;
      if (log.type === 'tie') tie += log.amount * mult;
      if (log.type === 'bag') bag += log.amount * mult;
      if (log.type === 'corn') corn += log.amount * mult;
      if (log.type === 'oil') oil += log.amount * mult;
      if (log.type === 'sugar') sugar += log.amount * mult;

      const price = Number(log.price) || 0;
      if (log.action === 'add') {
        totalSpent += price;
        if (log.type === 'rice') riceSpent += price;
        if (log.type === 'tie') tieSpent += price;
        if (log.type === 'bag') bagSpent += price;
        if (log.type === 'corn') cornSpent += price;
        if (log.type === 'oil') oilSpent += price;
        if (log.type === 'sugar') sugarSpent += price;
      } else if (log.action === 'remove') {
        totalSpent -= price;
        if (log.type === 'rice') riceSpent -= price;
        if (log.type === 'tie') tieSpent -= price;
        if (log.type === 'bag') bagSpent -= price;
        if (log.type === 'corn') cornSpent -= price;
        if (log.type === 'oil') oilSpent -= price;
        if (log.type === 'sugar') sugarSpent -= price;
      }
    });
    return { rice, tie, bag, totalSpent, riceSpent, tieSpent, bagSpent, corn, oil, sugar, cornSpent, oilSpent, sugarSpent };
  }, [inventoryLogs]);

  const currentStock = useMemo(() => {
    let usedRice = 0;
    let usedTieAndBag = 0;
    
    reports.forEach(r => {
      usedRice += Number(r.inventory?.usedRice || 0);
      const sales = Number(r.totalSales || 0);
      usedTieAndBag += Math.floor(sales / 5000);
    });

    return {
      riceKg: inventoryTotals.rice - usedRice,
      tie: inventoryTotals.tie - usedTieAndBag,
      bag: inventoryTotals.bag - usedTieAndBag,
      totalRiceIn: inventoryTotals.rice,
      usedRice,
      totalTieIn: inventoryTotals.tie,
      totalBagIn: inventoryTotals.bag,
      usedTieAndBag,
      totalSpent: inventoryTotals.totalSpent,
      riceSpent: inventoryTotals.riceSpent,
      tieSpent: inventoryTotals.tieSpent,
      bagSpent: inventoryTotals.bagSpent
    };
  }, [reports, inventoryTotals]);


  const chipStock = useMemo(() => {
    const result = {};
    CHIP_FLAVORS.forEach(f => { result[f] = (Number(chipStockWarehouse[f])||0) + (Number(chipStockSejong[f])||0) + (Number(chipStockPocheon[f])||0); });
    return result;
  }, [chipStockWarehouse, chipStockSejong, chipStockPocheon]);

  // 일 평균 사용량 (26년 5월 1일 기준)
  const averagesSinceMay2026 = useMemo(() => {
    const targetReports = reports.filter(r => r.date >= '2026-05-01');
    const uniqueDays = new Set(targetReports.map(r => r.date)).size;
    if (uniqueDays === 0) return { rice: 0, tie: 0, bag: 0 };

    let totalRice = 0;
    let totalSales = 0;
    targetReports.forEach(r => {
      totalRice += Number(r.inventory?.usedRice || 0);
      totalSales += Number(r.totalSales || 0);
    });

    const totalTieAndBag = Math.floor(totalSales / 5000);

    return {
      rice: (totalRice / uniqueDays).toFixed(1),
      tie: Math.round(totalTieAndBag / uniqueDays),
      bag: Math.round(totalTieAndBag / uniqueDays)
    };
  }, [reports]);

  // 이번 달 남은 영업일 계산: 집계달력 기준 이번 달 전체 일수 - 휴무일 - 상/하 마감 모두 제출된 일자
  const remainingDaysThisMonth = useMemo(() => {
    const todayStr = getTodayString();
    const todayDate = new Date(todayStr);
    const year = todayDate.getFullYear();
    const month = todayDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let count = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (!holidays.includes(dStr)) {
        const hasSang = reports.some(r => r.date === dStr && r.location === '상행선');
        const hasHa = reports.some(r => r.date === dStr && r.location === '하행선');
        if (!(hasSang && hasHa)) {
          count++;
        }
      }
    }
    return count;
  }, [holidays, reports]);

  const dailyStatus = useMemo(() => {
    const today = formData.date;
    return {
      상행선: reports.some(r => r.date === today && r.location === '상행선') ? '제출완료' : '미제출',
      하행선: reports.some(r => r.date === today && r.location === '하행선') ? '제출완료' : '미제출'
    };
  }, [reports, formData.date]);

  const workCalc = useMemo(() => {
    if (!formData.workStart || !formData.workEnd) return null;
    const [sh, sm] = formData.workStart.split(':').map(Number);
    const [eh, em] = formData.workEnd.split(':').map(Number);
    const totalMins = (eh * 60 + em) - (sh * 60 + sm);
    if (totalMins <= 0) return null;
    const totalHours = totalMins / 60;
    const breakHours = Math.floor(totalHours / 4) * 0.5;
    const paidHours = totalHours - breakHours;
    return { totalHours, breakHours, paidHours, dailyPay: Math.round(paidHours * HOURLY_RATE) };
  }, [formData.workStart, formData.workEnd]);

  const allTimeStats = useMemo(() => {
    const total = reports.reduce((s, r) => s + (Number(r.totalSales) || 0), 0);
    const cash = reports.reduce((s, r) => s + (Number(r.sales?.cash) || 0), 0);
    const card = reports.reduce((s, r) => s + (Number(r.sales?.card) || 0), 0);
    const sang = reports.filter(r => r.location === '상행선').reduce((s, r) => s + (Number(r.totalSales) || 0), 0);
    const ha = reports.filter(r => r.location === '하행선').reduce((s, r) => s + (Number(r.totalSales) || 0), 0);
    const commission = total * 0.4;
    const profit = total * 0.6;

    // 누적 영업일수 및 평균 매출 계산
    const uniqueDaysSet = new Set(reports.map(r => r.date));
    const cumulativeOperatingDays = uniqueDaysSet.size;
    const avgDailySales = cumulativeOperatingDays > 0 ? Math.round(total / cumulativeOperatingDays) : 0;

    // 올해 남은 영업일수 계산
    let remainingDaysThisYear = 0;
    const todayStr = getTodayString();
    const year = parseInt(todayStr.split('-')[0]);
    
    const current = new Date(todayStr + "T00:00:00");
    const end = new Date(`${year}-12-31T00:00:00`);
    
    while (current <= end) {
      const y = current.getFullYear();
      const m = String(current.getMonth() + 1).padStart(2, '0');
      const day = String(current.getDate()).padStart(2, '0');
      const dStr = `${y}-${m}-${day}`;

      // 휴무일이 아니고, 이미 리포트가 제출된 날이 아니면 카운트
      if (!holidays.includes(dStr) && !uniqueDaysSet.has(dStr)) {
        remainingDaysThisYear++;
      }
      current.setDate(current.getDate() + 1);
    }

    // 기대 매출 예측 (현재 누적 + 평균매출 * 남은영업일수)
    const expectedYearlySales = total + (avgDailySales * remainingDaysThisYear);

    return { total, cash, card, sang, ha, commission, profit, cumulativeOperatingDays, remainingDaysThisYear, avgDailySales, expectedYearlySales };
  }, [reports, holidays]);

  // 로스 통계 및 전반적인 월간 통계 계산
  const monthlyStats = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const mReports = reports.filter(r => { const d = new Date(r.date); return d.getFullYear() === year && d.getMonth() === month; });
    
    const dailyMap = {};
    mReports.forEach(r => {
      if (!dailyMap[r.date]) dailyMap[r.date] = 0;
      dailyMap[r.date] += (Number(r.totalSales) || 0);
    });

    let validDays = Object.keys(dailyMap).filter(date => !holidays.includes(date) && dailyMap[date] > 0);
    let maxDay = null;
    let minDay = null;

    if (validDays.length > 0) {
      validDays.sort((a, b) => dailyMap[b] - dailyMap[a]); 
      maxDay = { date: validDays[0], sales: dailyMap[validDays[0]] };
      minDay = { date: validDays[validDays.length - 1], sales: dailyMap[validDays[validDays.length - 1]] };
    }

    const total = mReports.reduce((s, r) => s + (Number(r.totalSales) || 0), 0);
    const popcorn = mReports.reduce((s, r) => s + (Number(r.sales?.popcorn) || 0), 0);
    const heong = total - popcorn;
    const popcornPct = total > 0 ? Math.round((popcorn / total) * 100) : 0;
    const heongPct = total > 0 ? 100 - popcornPct : 0;
    const profit = total * 0.6;
    const sang = mReports.filter(r => r.location === '상행선').reduce((s, r) => s + (Number(r.totalSales) || 0), 0);
    const ha = mReports.filter(r => r.location === '하행선').reduce((s, r) => s + (Number(r.totalSales) || 0), 0);
    const cash = mReports.reduce((s, r) => s + (Number(r.sales?.cash) || 0), 0);
    const card = mReports.reduce((s, r) => s + (Number(r.sales?.card) || 0), 0);
    const cashPercent = total > 0 ? Math.round((cash / total) * 100) : 0;
    const cardPercent = total > 0 ? Math.round((card / total) * 100) : 0;
    
    // 쌀 및 로스 계산 추가
    const totalRice = mReports.reduce((s, r) => s + (Number(r.inventory?.usedRice) || 0), 0);
    const totalLoss = mReports.reduce((s, r) => s + (Number(r.inventory?.loss) || 0), 0);
    const lossPercentage = totalRice > 0 ? ((totalLoss / totalRice) * 100).toFixed(1) : 0;

    const uniqueDaysCount = new Set(mReports.map(r => r.date)).size;
    const monthHolidaysCount = holidays.filter(h => {
      const d = new Date(h);
      return d.getFullYear() === year && d.getMonth() === month;
    }).length;

    const avgRicePerDay = uniqueDaysCount > 0 ? (totalRice / uniqueDaysCount).toFixed(1) : 0;
    const cumulativeRiceCost = totalRice * UNIT_PRICES.rice;

    const expectedSales = totalRice * 42735;
    const lossAmount = expectedSales - total;
    const avgDailySales = uniqueDaysCount > 0 ? Math.round(total / uniqueDaysCount) : 0;
    const targetDifference = avgDailySales - 1900000;

    const sangCash = mReports.filter(r => r.location === '상행선').reduce((s, r) => s + (Number(r.sales?.cash) || 0), 0);
    const haCash = mReports.filter(r => r.location === '하행선').reduce((s, r) => s + (Number(r.sales?.cash) || 0), 0);
    const sangCashPercent = sang > 0 ? Math.round((sangCash / sang) * 100) : 0;
    const haCashPercent = ha > 0 ? Math.round((haCash / ha) * 100) : 0;

    const managerCashStats = {};
    mReports.forEach(r => {
      const w = r.worker;
      if (!w) return;
      if (!managerCashStats[w]) managerCashStats[w] = { cash: 0, total: 0 };
      managerCashStats[w].cash += Number(r.sales?.cash) || 0;
      managerCashStats[w].total += Number(r.totalSales) || 0;
    });
    const managerCashPercents = Object.entries(managerCashStats)
      .map(([name, s]) => ({ name, cashPercent: s.total > 0 ? Math.round((s.cash / s.total) * 100) : 0, total: s.total, cash: s.cash }))
      .sort((a, b) => b.total - a.total);

    return {
      total, profit, sang, ha, cash, card, cashPercent, cardPercent,
      popcorn, heong, popcornPct, heongPct,
      avgRicePerDay, cumulativeRiceCost, workingDays: uniqueDaysCount,
      holidayCount: monthHolidaysCount, maxDay, minDay,
      expectedSales, lossAmount, avgDailySales, targetDifference,
      totalRice, totalLoss, lossPercentage,
      sangCash, haCash, sangCashPercent, haCashPercent, managerCashPercents
    };
  }, [reports, calendarDate, holidays]);

  const CASH_WARNING_THRESHOLD = 0.12; // 현금 결제 감소로 16% → 12% (2026-11)

  const normalCashRate = useMemo(() => {
    const normalReports = reports.filter(r => {
      const t = Number(r.totalSales) || 0;
      const c = Number(r.sales?.cash) || 0;
      return t > 0 && c / t > CASH_WARNING_THRESHOLD;
    });
    const cashSum = normalReports.reduce((s, r) => s + (Number(r.sales?.cash) || 0), 0);
    const totalSum = normalReports.reduce((s, r) => s + (Number(r.totalSales) || 0), 0);
    return totalSum > 0 ? cashSum / totalSum : 0.30;
  }, [reports]);

  const filteredReports = useMemo(() => {
    let result = [...reports];
    if (filterType === 'LOCATION') {
      result = reports.filter(r => r.location === filterValue);
    } else if (filterType === 'WORKER') {
      result = reports.filter(r => r.worker === filterValue);
    }
    return result;
  }, [reports, filterType, filterValue]);

  // 스케쥴 및 급여 통합 계산 로직 (4대보험 및 식대 포함)
  const scheduleStats = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const managerMonthlyStats = {};
    const dailyLaborCosts = {};
    let grandTotalWage = 0;
    let grandTotalMeal = 0;
    let grandTotalInsurance = 0;

    // 2026년 4대보험 요율 (근로자 공제 / 사업주 부담)
    // 국민연금 4.75/4.75, 건강보험 3.595/3.595, 장기요양 건강보험료의 13.14% 절반(약 0.4724),
    // 고용보험 실업급여 0.9/0.9 + 고용안정·직업능력개발 0.25(사업주, 150인 미만),
    // 산재보험 0.86(사업주 전액, 도소매·음식·숙박업 0.8 + 출퇴근재해 0.06)
    const WORKER_FULL_DEDUCTION_RATE = 0.09717386; // 근로자 공제 합계 약 9.7174% (산재 0%)
    const WORKER_PARTIAL_DEDUCTION_RATE = 0.009; // 근로자 공제 고용보험 0.9%만
    const FULL_INSURANCE_RATE = 0.10827386; // 사업주 부담 약 10.8274% (4대보험 전면)
    const PARTIAL_INSURANCE_RATE = 0.0201; // 사업주 부담 2.01% (고용 1.15 + 산재 0.86)
    const MEAL_ALLOWANCE = 9900;

    Object.entries(schedules).forEach(([key, data]) => {
      const [dateStr, loc] = key.split('_');
      const d = new Date(dateStr);
      if (d.getFullYear() === year && d.getMonth() === month && !holidays.includes(dateStr)) {
        if (!managerMonthlyStats[data.manager]) {
          managerMonthlyStats[data.manager] = { totalDays: 0, totalWage: 0, sangDays: 0, sangWage: 0, haDays: 0, haWage: 0, weeklyDays: {} };
        }
        managerMonthlyStats[data.manager].totalDays += 1;
        managerMonthlyStats[data.manager].totalWage += (data.wage || 0);

        // Calculate Week Number for "주 15시간(주 2일) 이상" check
        const wYear = d.getFullYear();
        const wNum = Math.ceil(((d - new Date(wYear, 0, 1)) / 86400000 + new Date(wYear, 0, 1).getDay() + 1) / 7);
        const weekKey = `${wYear}-W${wNum}`;
        managerMonthlyStats[data.manager].weeklyDays[weekKey] = (managerMonthlyStats[data.manager].weeklyDays[weekKey] || 0) + 1;

        if (loc === '상행선') {
          managerMonthlyStats[data.manager].sangDays += 1;
          managerMonthlyStats[data.manager].sangWage += (data.wage || 0);
        } else if (loc === '하행선') {
          managerMonthlyStats[data.manager].haDays += 1;
          managerMonthlyStats[data.manager].haWage += (data.wage || 0);
        }
      }
    });

    const NO_MEAL_MANAGERS = ['김정희'];

    Object.entries(managerMonthlyStats).forEach(([mgr, stats]) => {
      stats.totalHours = stats.totalDays * 10;

      stats.isOver15hPerWeek = Object.values(stats.weeklyDays).some(c => c >= 2);
      stats.isOver60hPerMonth = stats.totalHours >= 60;

      if (stats.isOver15hPerWeek || stats.isOver60hPerMonth) {
        stats.insuranceType = 'FULL';
        stats.insuranceRate = FULL_INSURANCE_RATE;
      } else {
        stats.insuranceType = 'PARTIAL';
        stats.insuranceRate = PARTIAL_INSURANCE_RATE;
      }

      stats.totalMeal = NO_MEAL_MANAGERS.includes(mgr) ? 0 : stats.totalDays * MEAL_ALLOWANCE;
      stats.totalInsurance = Math.round(stats.totalWage * stats.insuranceRate);
      stats.totalCost = stats.totalWage + stats.totalMeal + stats.totalInsurance;

      grandTotalWage += stats.totalWage;
      grandTotalMeal += stats.totalMeal;
      grandTotalInsurance += stats.totalInsurance;
    });

    // 일별 인건비 합산 (달력 및 비용관리 탭용)
    Object.entries(schedules).forEach(([key, data]) => {
      const [dateStr, loc] = key.split('_');
      const d = new Date(dateStr);
      if (d.getFullYear() === year && d.getMonth() === month && !holidays.includes(dateStr)) {
         const stats = managerMonthlyStats[data.manager];
         if (stats) {
            const wage = data.wage || 0;
            const insurance = Math.round(wage * stats.insuranceRate);
            const mealForDay = NO_MEAL_MANAGERS.includes(data.manager) ? 0 : MEAL_ALLOWANCE;
            const dailyCost = wage + mealForDay + insurance;
            if (!dailyLaborCosts[dateStr]) dailyLaborCosts[dateStr] = 0;
            dailyLaborCosts[dateStr] += dailyCost;
         }
      }
    });

    return {
      managerMonthlyStats,
      grandTotalWage,
      grandTotalMeal,
      grandTotalInsurance,
      grandTotalLaborCost: grandTotalWage + grandTotalMeal + grandTotalInsurance,
      FULL_INSURANCE_RATE,
      PARTIAL_INSURANCE_RATE,
      MEAL_ALLOWANCE,
      dailyLaborCosts
    };
  }, [schedules, calendarDate, holidays]);

  // 실제 인건비: 출근보고 + 1일 단기 계약서의 일급(세전). 같은 날·같은 근무자는 계약서 기준으로 한 번만 합산
  const actualLabor = useMemo(() => {
    const monthPrefix = `${calendarDate.getFullYear()}-${String(calendarDate.getMonth() + 1).padStart(2, '0')}`;
    const byKey = {};
    attendanceRecords.forEach(a => { if ((a.date || '').startsWith(monthPrefix)) byKey[`${a.date}|${a.worker}`] = a; });
    standaloneContracts.forEach(c => { if (c.type === 'daily' && (c.date || '').startsWith(monthPrefix)) byKey[`${c.date}|${c.worker}`] = c; });
    const daily = {};
    let total = 0;
    Object.values(byKey).forEach(r => {
      const wc = calcWorkFromTimes(r.workStart, r.workEnd, r.hourlyRate || HOURLY_RATE);
      if (!wc) return;
      daily[r.date] = (daily[r.date] || 0) + wc.dailyPay;
      total += wc.dailyPay;
    });
    return { daily, total };
  }, [attendanceRecords, standaloneContracts, calendarDate]);

  // 비용 관리 통계 계산 (수동 입력 + 자동 인건비 + 자동 재료비 통합)
  const monthlyCosts = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    let totalManual = 0;
    let manualByDate = {};
    let dailyMaterialCosts = {};
    let totalMaterial = 0;
    
    let categoryTotals = {
      '인건비(자동)': actualLabor.total,
      '재료비(자동)': 0
    };
    COST_CATEGORIES.forEach(c => { if (categoryTotals[c] === undefined) categoryTotals[c] = 0; });

    // 1. 수동 비용
    costs.forEach(c => {
       const d = new Date(c.date);
       if (d.getFullYear() === year && d.getMonth() === month) {
           const amt = Number(c.amount) || 0;
           totalManual += amt;
           if (!manualByDate[c.date]) manualByDate[c.date] = [];
           manualByDate[c.date].push(c);
           
           if (categoryTotals[c.category] !== undefined) {
               categoryTotals[c.category] += amt;
           } else {
               categoryTotals['기타'] += amt;
           }
       }
    });

    // 2. 일별 재료비 자동 환산 (보고서 기준 - 단가 정확하게 반영됨)
    reports.forEach(r => {
      const d = new Date(r.date);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const usedRice = Number(r.inventory?.usedRice) || 0;
        const sales = Number(r.totalSales) || 0;
        const usedBags = Math.floor(sales / 5000); // 5000원당 1봉지(빵끈1+비닐1)
        
        // 쌀(2500), 비닐(40), 빵끈(5) 정확한 합산 금액
        const materialCost = (usedRice * UNIT_PRICES.rice) + (usedBags * UNIT_PRICES.vinyl) + (usedBags * UNIT_PRICES.tie);
        
        if (materialCost > 0) {
          if (!dailyMaterialCosts[r.date]) dailyMaterialCosts[r.date] = 0;
          dailyMaterialCosts[r.date] += materialCost;
          totalMaterial += materialCost;
          categoryTotals['재료비(자동)'] += materialCost;
        }
      }
    });

    const totalLabor = actualLabor.total;
    const grandTotal = totalManual + totalLabor + totalMaterial;
    const sales = monthlyStats.total || 0;
    const costPercentage = sales > 0 ? ((grandTotal / sales) * 100).toFixed(1) : 0;

    const categoryBreakdown = Object.entries(categoryTotals)
      .filter(([_, amt]) => amt > 0)
      .map(([cat, amt]) => ({
        category: cat,
        amount: amt,
        percentage: grandTotal > 0 ? ((amt / grandTotal) * 100).toFixed(1) : 0
      }))
      .sort((a, b) => b.amount - a.amount);

    return { totalManual, manualByDate, dailyMaterialCosts, totalMaterial, grandTotal, costPercentage, totalLabor, categoryBreakdown };
  }, [costs, actualLabor, calendarDate, monthlyStats, reports]);


  const downloadCSV = () => {
    // 엑셀 다운로드 포맷에 로스와 남은 쌀박스 추가 반영
    const headers = ['일자', '위치', '매니저', '총매출', '현금', '카드', '사용한쌀(kg)', '로스(kg)', '원재료 재고(뻥쌀 Box)', '포장된 뻥튀기', '면세칩(개)', '과세칩(개)', '칩 매출', '쌍화차(개)', '쌍화차 매출', '뻥튀기 순매출', '개선사항'];
    const rows = filteredReports.map(r => { const chip = getReportChip(r), tea = getReportTea(r), chipAmt = chip?.amount || 0; return [
      r.date, r.location, r.worker, r.totalSales, r.sales?.cash, r.sales?.card, 
      r.inventory?.usedRice || 0, r.inventory?.loss || 0, r.inventory?.remainingRiceBoxes || '', r.inventory?.stockCount || 0, 
      chip ? Math.round(chip.free.count) : 0, chip ? Math.round(chip.tax.count) : 0, chipAmt, tea.count, tea.amount, Number(r.totalSales || 0) - chipAmt - tea.amount,
      (r.notes || "").replace(/,/g, " ")
    ]; });
    const csvContent = "\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `하트뻥튀기_업무보고_${getTodayString()}.csv`;
    link.click();
  };

  const downloadWageCSV = () => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth() + 1;
    const rrnMap = { ...staticRrns };
    dbManagers.forEach(m => { if (m.name) rrnMap[m.name.trim()] = m.rrn || rrnMap[m.name.trim()] || ''; });
    const headers = ['매니저', '주민등록번호', '근무일수', '기본급여', '식대', '보험료', '인건비총합', '보험유형'];
    const rows = Object.entries(scheduleStats.managerMonthlyStats)
      .filter(([_, s]) => s.totalDays > 0)
      .sort((a, b) => b[1].totalDays - a[1].totalDays)
      .map(([mgr, stats]) => {
        const rrn = rrnMap[mgr.trim()] || '';
        return [
          mgr, rrn, stats.totalDays, stats.totalWage, stats.totalMeal,
          stats.totalInsurance, stats.totalCost,
          stats.insuranceType === 'FULL' ? '4대보험' : '고용/산재'
        ];
      });
    const csvContent = "﻿" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `하트뻥튀기_인건비명세_${year}년${String(month).padStart(2,'0')}월.csv`;
    link.click();
  };

  const renderCalendar = () => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(<div key={`empty-${i}`} className="p-2"></div>);
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const dayReports = reports.filter(r => r.date === dStr);
      const sangSales = dayReports.filter(r => r.location === '상행선').reduce((s, r) => s + (Number(r.totalSales)||0), 0);
      const haSales = dayReports.filter(r => r.location === '하행선').reduce((s, r) => s + (Number(r.totalSales)||0), 0);
      const sales = sangSales + haSales;
      const isHoliday = holidays.includes(dStr);
      
      days.push(
        <div 
          key={d} 
          onClick={() => toggleHoliday(dStr)}
          className={`p-1.5 border border-gray-200 min-h-[90px] flex flex-col rounded-lg cursor-pointer transition-all hover:bg-gray-50 ${dStr === getTodayString() ? 'bg-gray-100 border-gray-400' : isHoliday ? 'bg-gray-50 border-gray-200 opacity-50' : 'bg-white'}`}
        >
          <span className={`text-xs font-semibold ${isHoliday ? 'text-gray-400' : 'text-gray-700'}`}>{d}</span>
          {isHoliday && <span className="text-[10px] font-semibold text-gray-400 mt-1 uppercase tracking-tighter text-center">휴무</span>}
          {!isHoliday && (sangSales > 0 || haSales > 0) && (
            <div className="mt-auto flex flex-col items-end space-y-[2px] pt-1">
              {sangSales > 0 && <span className="text-[8px] font-semibold text-red-600 leading-none flex items-center justify-end gap-0.5">상:{formatComma(sangSales)} <ArrowUp size={8} style={{transform:'rotate(20deg)'}}/></span>}
              {haSales > 0 && <span className="text-[8px] font-semibold text-blue-600 leading-none flex items-center justify-end gap-0.5">하:{formatComma(haSales)} <ArrowDown size={8} style={{transform:'rotate(20deg)'}}/></span>}
              <span className="text-[9px] font-bold text-gray-900 border-t border-gray-200 pt-[2px] mt-[2px] w-full text-right leading-none">합:{formatComma(sales)}</span>
            </div>
          )}
        </div>
      );
    }
    return days;
  };

  const renderScheduleCalendar = (location) => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(<div key={`empty-${location}-${i}`} className="p-2"></div>);
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const isHoliday = holidays.includes(dStr);
      const scheduleData = schedules[`${dStr}_${location}`];
      const assignedManager = scheduleData?.manager;
      const assignedWage = scheduleData?.wage || 0;
      const isToday = dStr === getTodayString();
      days.push(
        <div
          key={d}
          onClick={() => {
             if (!isHoliday) {
                setScheduleSelection({ date: dStr, location });
                setScheduleWage(scheduleData && scheduleData.wage ? String(scheduleData.wage) : '');
             }
          }}
          className={`p-1 border min-h-[70px] flex flex-col rounded-lg transition-all ${isToday ? 'border-gray-500 border-2' : 'border-gray-200'} ${isHoliday ? 'bg-gray-50 border-gray-100 cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-gray-400 bg-white active:scale-95'}`}
        >
          <span className={`text-xs font-semibold ${isToday ? 'text-gray-900' : isHoliday ? 'text-gray-300' : 'text-gray-500'}`}>{d}</span>
          {isHoliday && (
             <div className="mt-auto bg-gray-100 text-gray-400 p-1 rounded text-center text-[10px] font-semibold uppercase">휴무</div>
          )}
          {!isHoliday && assignedManager && (
            <div className="mt-auto">
              <div className={`px-0 py-[2px] rounded text-center text-[9px] font-semibold animate-in fade-in zoom-in border whitespace-nowrap overflow-hidden text-ellipsis tracking-tighter flex flex-col ${getManagerColor(assignedManager)}`}>
                <span>{assignedManager}</span>
                {assignedWage > 0 && <span className="text-[7px] border-t border-black/10 pt-[1px] mt-[1px] opacity-80">{formatComma(assignedWage)}원</span>}
              </div>
            </div>
          )}
        </div>
      );
    }
    return days;
  };

  const renderCostCalendar = () => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(<div key={`empty-cost-${i}`} className="p-2"></div>);
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const isHoliday = holidays.includes(dStr);
      const isToday = dStr === getTodayString();
      const manualList = monthlyCosts.manualByDate[dStr] || [];
      const manualSum = manualList.reduce((acc, c) => acc + Number(c.amount), 0);
      const laborSum = actualLabor.daily[dStr] || 0;
      const materialSum = monthlyCosts.dailyMaterialCosts[dStr] || 0;
      const totalDaily = manualSum + laborSum + materialSum;
      
      days.push(
        <div 
          key={d} 
          onClick={() => setCostSelectionDate(dStr)}
          className={`p-1.5 border min-h-[90px] flex flex-col rounded-lg transition-all ${isToday ? 'border-gray-500 border-2 bg-gray-50' : 'border-gray-200 bg-white'} cursor-pointer hover:border-gray-400 active:scale-95`}
        >
          <div className="flex justify-between items-start">
             <span className={`text-xs font-semibold ${isToday ? 'text-gray-900' : isHoliday ? 'text-gray-300' : 'text-gray-600'}`}>{d}</span>
             {isHoliday && <span className="text-[8px] font-semibold text-gray-400 bg-gray-100 px-1 rounded uppercase tracking-tighter">휴무</span>}
          </div>
          <div className="mt-auto space-y-[2px] pt-1">
             {laborSum > 0 && <div className="text-[8px] font-semibold bg-blue-100 text-blue-800 rounded px-1 flex justify-between"><span>인건비</span><span>{formatComma(laborSum)}</span></div>}
             {materialSum > 0 && <div className="text-[8px] font-semibold bg-green-100 text-green-800 rounded px-1 flex justify-between"><span>재료비(자동)</span><span>{formatComma(materialSum)}</span></div>}
             {manualSum > 0 && <div className="text-[8px] font-semibold bg-gray-200 text-gray-800 rounded px-1 flex justify-between"><span>기타수동</span><span>{formatComma(manualSum)}</span></div>}
             {(laborSum > 0 || manualSum > 0 || materialSum > 0) && <div className="text-[9px] font-bold text-right border-t border-gray-200 mt-[2px] pt-[2px] text-gray-900">{formatComma(totalDaily)}원</div>}
          </div>
        </div>
      );
    }
    return days;
  };

  const NavigationMenu = () => (
    <div className={`fixed inset-0 z-50 flex transition-opacity duration-300 ${isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)} />
      <div className={`relative w-64 bg-white h-full shadow-2xl transition-transform duration-300 transform ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b border-gray-200 bg-gray-900 text-white">
          <h2 className="font-bold text-xl flex items-center gap-2">메뉴</h2>
        </div>
        <div className="p-4 space-y-2">
          <button onClick={() => { setView('form'); setIsMenuOpen(false); }} className={`w-full flex items-center gap-3 p-4 rounded-xl font-medium transition-all ${view === 'form' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
            <FileText size={20}/> 업무공유 리포트
          </button>
          <button onClick={() => { setView('notices'); setIsMenuOpen(false); }} className={`w-full flex items-center gap-3 p-4 rounded-xl font-medium transition-all ${view === 'notices' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
            <BookOpen size={20}/> 운영 참고사항
          </button>
          <button onClick={() => { setView('reference'); setIsMenuOpen(false); }} className={`w-full flex items-center gap-3 p-4 rounded-xl font-medium transition-all ${view === 'reference' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
            <ImageIcon size={20}/> 사진 레퍼런스
          </button>
          <div className="pt-4 pb-2 px-4 text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Manuals</div>
          <button onClick={() => { setView('manual_open'); setIsMenuOpen(false); }} className={`w-full flex items-center gap-3 p-4 rounded-xl font-medium transition-all ${view === 'manual_open' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
            <BookOpen size={20}/> 오픈 매뉴얼
          </button>
          <button onClick={() => { setView('manual_close'); setIsMenuOpen(false); }} className={`w-full flex items-center gap-3 p-4 rounded-xl font-medium transition-all ${view === 'manual_close' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
            <Clock size={20}/> 마감 매뉴얼
          </button>
        </div>
      </div>
    </div>
  );

  const renderView = () => {
    if (view === 'home') {
      return (
        <div className="max-w-md mx-auto min-h-screen bg-white flex flex-col font-sans">
          <div className="flex-1 flex flex-col items-center pt-16 pb-6 px-6">
            <div className="w-24 h-24 rounded-3xl bg-red-50 flex items-center justify-center mb-6 shadow-sm border border-red-100">
              <span style={{fontSize:'52px', lineHeight:1}}>❤️</span>
            </div>
            <h1 className="text-3xl font-black text-gray-900 mb-1 tracking-tight">처인휴게소</h1>
            <p className="text-base font-semibold text-red-500 mb-6">하트뻥튀기</p>
            <p className="text-sm text-gray-500 text-center mb-10 leading-relaxed">
              근무자 페이지에 오신 것을 환영합니다.<br/>원하는 메뉴를 눌러주세요.
            </p>
            <div className="grid grid-cols-3 gap-3 w-full">
              {[
                { label: '출근', icon: <UserPlus size={26}/>, action: () => { setAttendanceForm({ worker: '', location: '', photo: null, workStart: defaultWorkStart(getTodayString()), workEnd: '18:00', date: getTodayString() }); setAttendanceSuccess(false); setView('attendance'); }},
                { label: '마감', icon: <FileText size={26}/>, action: () => setView('form')},
                { label: '근로\n계약서', icon: <PenLine size={26}/>, action: () => { setContractViewType('selection'); setDailyContractForm({ worker:'', location:'', workStart:'', workEnd:'', date:getTodayString(), isTemp:false }); setDailyContractSig(''); setDailyContractSaved(false); setTermContractForm({ worker:'', contractStart:getTodayString(), contractEnd:'' }); setTermContractSig(''); setTermContractSaved(false); setView('contract'); }},
                { label: '오픈\n메뉴얼', icon: <Play size={26}/>, action: () => setView('manual_open')},
                { label: '마감\n메뉴얼', icon: <Clock size={26}/>, action: () => setView('manual_close')},
              ].map(item => (
                <button key={item.label} onClick={item.action}
                  className="aspect-square bg-gray-50 rounded-2xl border border-gray-200 flex flex-col items-center justify-center gap-2 text-gray-800 active:scale-95 transition-all hover:bg-gray-100 shadow-sm">
                  <span className="text-gray-600">{item.icon}</span>
                  <span className="text-xs font-bold whitespace-pre-line text-center leading-snug">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="pb-12 flex justify-center border-t border-gray-100 pt-6">
            <button onClick={() => setView('login')} className="flex items-center gap-2 text-gray-400 hover:text-gray-700 transition-colors py-2 px-4">
              <Lock size={16}/> <span className="text-sm font-medium">운영자 페이지</span>
            </button>
          </div>
        </div>
      );
    }

    if (view === 'login') {
      return (
        <div className="max-w-md mx-auto min-h-screen flex items-center justify-center p-4 bg-gray-50 font-sans">
          <div className="bg-white p-8 rounded-2xl shadow-sm w-full border border-gray-200 text-center">
            <h2 className="text-2xl font-bold mb-8 text-gray-900">관리자 접속</h2>
            <form onSubmit={(e) => { e.preventDefault(); if (adminPwd === ADMIN_PWD) { setView('admin'); setIsAdmin(true); setAdminPwd(''); } else setAlertMessage('인증 암호가 일치하지 않습니다.'); }} className="space-y-6">
              <input type="password" autoFocus value={adminPwd} onChange={e=>setAdminPwd(e.target.value)} className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none text-center text-3xl tracking-widest focus:ring-2 ring-gray-400 text-gray-900" placeholder="••••••" />
              <button type="submit" className="w-full bg-gray-900 text-white py-4 rounded-xl font-semibold text-lg active:scale-95 transition-transform">인증하기</button>
            </form>
            <button onClick={()=>setView('form')} className="mt-6 text-gray-500 hover:text-gray-900 font-medium text-sm underline transition-colors">돌아가기</button>
          </div>
        </div>
      );
    }

    if (view === 'admin') {
      return (
        <div className="max-w-4xl mx-auto bg-gray-50 min-h-screen pb-32 font-sans">
          <header className="bg-white p-6 sticky top-0 z-30 border-b border-gray-200 flex justify-between items-center shadow-sm">
            <button onClick={() => setView('home')} className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"><ChevronLeft size={14} className="text-gray-700"/><span className="text-xs font-semibold text-gray-700">첫 페이지로</span></button>
            <h1 className="font-bold text-xl flex items-center gap-2 text-gray-900"><BarChart3 className="text-gray-600"/> 운영 관리 시스템</h1>
            <button onClick={()=>{setView('form'); setIsAdmin(false);}} className="p-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"><LogOut size={20} className="text-gray-900"/></button>
          </header>
          
          <div className="p-4 space-y-6">
            {/* 공통 상단: 월간 누적 매출 및 월 변경 */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6 animate-in slide-in-from-top-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                 <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <button onClick={()=>setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth()-1, 1))} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-colors"><ChevronLeft size={20}/></button>
                      <h3 className="text-lg font-bold text-gray-800">{calendarDate.getFullYear()}년 {calendarDate.getMonth()+1}월 누적 매출</h3>
                      <button onClick={()=>setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth()+1, 1))} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-colors"><ChevronRight size={20}/></button>
                    </div>
                    <p className="text-4xl font-bold text-gray-900 tracking-tight leading-none pt-2">{monthlyStats.total.toLocaleString()}원</p>
                    <p className="text-sm font-medium text-gray-500 tracking-tight">💰 정산 예정 금액 (60%): {(monthlyStats.total * 0.6).toLocaleString()}원</p>
                 </div>
                 <button onClick={downloadCSV} className="bg-gray-900 text-white px-5 py-3 rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-gray-800 active:scale-95 shadow-sm transition-all"><FileSpreadsheet size={18}/> 엑셀(CSV) 다운로드</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                 <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                    <h4 className="text-[10px] font-semibold text-red-500 mb-1 uppercase tracking-tighter flex items-center gap-1">상행선 누적 <ArrowUp size={12} className="text-red-500" style={{transform:'rotate(20deg)'}}/></h4>
                    <p className="text-xl font-bold text-red-700">{monthlyStats.sang.toLocaleString()}원</p>
                 </div>
                 <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                    <h4 className="text-[10px] font-semibold text-blue-500 mb-1 uppercase tracking-tighter flex items-center gap-1">하행선 누적 <ArrowDown size={12} className="text-blue-500" style={{transform:'rotate(20deg)'}}/></h4>
                    <p className="text-xl font-bold text-blue-700">{monthlyStats.ha.toLocaleString()}원</p>
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                 <div className="bg-white p-4 rounded-xl border border-gray-200">
                    <h4 className="text-[10px] font-semibold text-gray-400 mb-1 uppercase tracking-tighter">현금 누적 ({monthlyStats.cashPercent}%)</h4>
                    <p className="text-xl font-bold text-gray-700">{monthlyStats.cash.toLocaleString()}원</p>
                 </div>
                 <div className="bg-white p-4 rounded-xl border border-gray-200">
                    <h4 className="text-[10px] font-semibold text-gray-400 mb-1 uppercase tracking-tighter">카드 누적 ({monthlyStats.cardPercent}%)</h4>
                    <p className="text-xl font-bold text-gray-700">{monthlyStats.card.toLocaleString()}원</p>
                 </div>
              </div>
              {monthlyStats.popcorn > 0 && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
                    <h4 className="text-[10px] font-semibold text-amber-600 mb-1 uppercase tracking-tighter">뻥튀기 누적 ({monthlyStats.heongPct}%)</h4>
                    <p className="text-xl font-bold text-amber-700">{monthlyStats.heong.toLocaleString()}원</p>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100">
                    <h4 className="text-[10px] font-semibold text-yellow-600 mb-1 uppercase tracking-tighter">팝콘 누적 ({monthlyStats.popcornPct}%)</h4>
                    <p className="text-xl font-bold text-yellow-700">{monthlyStats.popcorn.toLocaleString()}원</p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-100">
                 <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                    <h4 className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-tighter">1일 평균 쌀 사용량</h4>
                    <p className="text-xl font-bold text-gray-800">{monthlyStats.avgRicePerDay}kg</p>
                 </div>
                 <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                    <h4 className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-tighter">누적 쌀 금액 (환산)</h4>
                    <p className="text-xl font-bold text-gray-800">{Number(monthlyStats.cumulativeRiceCost).toLocaleString()}원</p>
                 </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3 pt-2">
                 <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                    <h4 className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-tighter">기대 매출 (쌀 기준)</h4>
                    <p className="text-xl font-bold text-gray-800">{monthlyStats.expectedSales.toLocaleString()}원</p>
                 </div>
                 <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                    <h4 className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-tighter">로스+시식 환산액</h4>
                    <p className="text-xl font-bold text-gray-800">{monthlyStats.lossAmount.toLocaleString()}원</p>
                 </div>
              </div>
            </div>

            <div className="flex flex-wrap bg-white p-2 rounded-xl border border-gray-200 shadow-sm gap-1">
              <button onClick={()=>setAdminViewMode('calendar')} className={`flex-1 min-w-[60px] py-3 rounded-lg text-[13px] font-semibold transition-all ${adminViewMode==='calendar'?'bg-gray-900 text-white shadow-sm':'text-gray-500 hover:bg-gray-50'}`}>집계 달력</button>
              <button onClick={()=>setAdminViewMode('list')} className={`flex-1 min-w-[60px] py-3 rounded-lg text-[13px] font-semibold transition-all ${adminViewMode==='list'?'bg-gray-900 text-white shadow-sm':'text-gray-500 hover:bg-gray-50'}`}>리포트 목록</button>
              <button onClick={()=>setAdminViewMode('labor')} className={`flex-1 min-w-[60px] py-3 rounded-lg text-[13px] font-semibold transition-all ${adminViewMode==='labor'?'bg-gray-900 text-white shadow-sm':'text-gray-500 hover:bg-gray-50'}`}>근로/급여</button>
              <button onClick={()=>setAdminViewMode('inventory')} className={`flex-1 min-w-[60px] py-3 rounded-lg text-[13px] font-semibold transition-all ${adminViewMode==='inventory'?'bg-gray-900 text-white shadow-sm':'text-gray-500 hover:bg-gray-50'}`}>재고 관리</button>
              <button onClick={()=>setAdminViewMode('cost')} className={`flex-1 min-w-[60px] py-3 rounded-lg text-[13px] font-semibold transition-all ${adminViewMode==='cost'?'bg-gray-900 text-white shadow-sm':'text-gray-500 hover:bg-gray-50'}`}>비용 관리</button>
            </div>

            {adminViewMode === 'calendar' && (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm animate-in fade-in">
                  <p className="text-center text-[10px] font-semibold text-gray-400 mb-4 uppercase tracking-widest">* 날짜를 클릭하면 휴무일로 설정할 수 있습니다.</p>
                  <div className="grid grid-cols-7 gap-1 text-center mb-3 text-[12px] font-semibold text-gray-400 uppercase tracking-widest">
                    {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=><div key={d}>{d}</div>)}
                  </div>
                  <div className="grid grid-cols-7 gap-1">{renderCalendar()}</div>
                  
                  <div className="mt-6 grid grid-cols-2 gap-3 border-t border-gray-100 pt-6">
                    <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 flex flex-col items-center">
                       <span className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-widest">총 영업 일수</span>
                       <span className="text-2xl font-bold text-gray-900">{monthlyStats.workingDays}일</span>
                    </div>
                    <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 flex flex-col items-center">
                       <span className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-widest">총 휴무 일수</span>
                       <span className="text-2xl font-bold text-gray-900">{monthlyStats.holidayCount}일</span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 flex flex-col items-center">
                       <span className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-widest">월 최고 매출일</span>
                       {monthlyStats.maxDay ? (
                         <>
                           <span className="text-sm font-semibold text-gray-700 tracking-tighter">{monthlyStats.maxDay.date.split('-').slice(1).join('/')}</span>
                           <span className="text-lg font-bold text-gray-900">{monthlyStats.maxDay.sales.toLocaleString()}원</span>
                         </>
                       ) : (
                         <span className="text-xs text-gray-400 mt-2">데이터 없음</span>
                       )}
                    </div>
                    <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 flex flex-col items-center">
                       <span className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-widest">월 최저 매출일</span>
                       {monthlyStats.minDay ? (
                         <>
                           <span className="text-sm font-semibold text-gray-700 tracking-tighter">{monthlyStats.minDay.date.split('-').slice(1).join('/')}</span>
                           <span className="text-lg font-bold text-gray-900">{monthlyStats.minDay.sales.toLocaleString()}원</span>
                         </>
                       ) : (
                         <span className="text-xs text-gray-400 mt-2">데이터 없음</span>
                       )}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 flex flex-col items-center">
                       <span className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-widest">일 평균 매출</span>
                       <span className="text-lg font-bold text-gray-900">{monthlyStats.avgDailySales.toLocaleString()}원</span>
                    </div>
                    <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 flex flex-col items-center">
                       <span className="text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-widest">목표(190만) 과부족</span>
                       <span className={`text-lg font-bold ${monthlyStats.targetDifference >= 0 ? 'text-gray-900' : 'text-gray-600'}`}>
                         {monthlyStats.targetDifference > 0 ? '+' : ''}{monthlyStats.targetDifference.toLocaleString()}원
                       </span>
                    </div>
                  </div>

                </div>

                <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm space-y-8">
                   <div className="text-center space-y-2">
                      <div className="inline-flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-1.5 rounded-full border border-gray-200 font-semibold text-xs uppercase tracking-widest"><TrendingUp size={14}/> 전체 기간 매출 통계</div>
                   </div>
                   <div className="space-y-4">
                      <div className="bg-gray-900 p-6 rounded-2xl text-white flex flex-col items-center justify-center space-y-1 shadow-sm border border-gray-800">
                         <span className="text-[10px] font-semibold opacity-60 uppercase tracking-[0.2em]">총 누적 매출</span>
                         <span className="text-3xl font-bold tracking-tight">{allTimeStats.total.toLocaleString()}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                         <div className="bg-gray-100 p-6 rounded-2xl text-gray-900 flex flex-col items-center justify-center space-y-1 border border-gray-200">
                            <div className="flex items-center gap-1.5"><Percent size={12} className="text-gray-500"/><span className="text-[10px] font-semibold text-gray-500 uppercase tracking-[0.1em]">누적 판매 수수료 (40%)</span></div>
                            <span className="text-2xl font-bold tracking-tight">{allTimeStats.commission.toLocaleString()}</span>
                         </div>
                         <div className="bg-gray-100 p-6 rounded-2xl text-gray-900 flex flex-col items-center justify-center space-y-1 border border-gray-200">
                            <div className="flex items-center gap-1.5"><PiggyBank size={12} className="text-gray-500"/><span className="text-[10px] font-semibold text-gray-500 uppercase tracking-[0.1em]">누적 영업이익 (60%)</span></div>
                            <span className="text-2xl font-bold tracking-tight">{allTimeStats.profit.toLocaleString()}</span>
                         </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                         <div className="bg-white p-6 rounded-2xl border border-gray-200 flex flex-col items-center justify-center space-y-1 shadow-sm">
                            <CalendarDays className="text-gray-400 mb-1" size={24}/>
                            <span className="text-[9px] font-semibold text-gray-500 uppercase tracking-widest">누적 / 남은 영업일수</span>
                            <span className="text-lg font-bold text-gray-900">{allTimeStats.cumulativeOperatingDays}일 <span className="text-sm font-normal text-gray-400">/ {allTimeStats.remainingDaysThisYear}일</span></span>
                         </div>
                         <div className="bg-white p-6 rounded-2xl border border-gray-200 flex flex-col items-center justify-center space-y-1 shadow-sm">
                            <Calculator className="text-gray-400 mb-1" size={24}/>
                            <span className="text-[9px] font-semibold text-gray-500 uppercase tracking-widest">1일 평균 매출</span>
                            <span className="text-lg font-bold text-gray-900">{allTimeStats.avgDailySales.toLocaleString()}원</span>
                         </div>
                      </div>
                      <div className="bg-indigo-50 p-6 rounded-2xl border border-indigo-100 flex flex-col items-center justify-center space-y-1 shadow-sm">
                         <div className="flex items-center gap-1.5 mb-1">
                            <TrendingUp className="text-indigo-500" size={20}/>
                            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">올해 12월 31일 기준 기대 매출 예측</span>
                         </div>
                         <span className="text-2xl font-black text-indigo-900">{allTimeStats.expectedYearlySales.toLocaleString()}원</span>
                         <span className="text-xs font-medium text-indigo-500/80 mt-1">현재 총 매출 + (평균 매출 × 남은 {allTimeStats.remainingDaysThisYear}일)</span>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                         <div className="bg-red-50 p-6 rounded-2xl border border-red-100 flex flex-col items-center justify-center space-y-1">
                            <div className="flex items-center gap-1 mb-1">
                              <MapPin className="text-red-400" size={20}/>
                              <ArrowUp size={20} className="text-red-500" style={{transform:'rotate(20deg)'}}/>
                            </div>
                            <span className="text-[9px] font-semibold text-red-500 uppercase tracking-widest">상행선 누적</span>
                            <span className="text-lg font-bold text-red-700">{allTimeStats.sang.toLocaleString()}원</span>
                         </div>
                         <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 flex flex-col items-center justify-center space-y-1">
                            <div className="flex items-center gap-1 mb-1">
                              <MapPin className="text-blue-400" size={20}/>
                              <ArrowDown size={20} className="text-blue-500" style={{transform:'rotate(20deg)'}}/>
                            </div>
                            <span className="text-[9px] font-semibold text-blue-500 uppercase tracking-widest">하행선 누적</span>
                            <span className="text-lg font-bold text-blue-700">{allTimeStats.ha.toLocaleString()}원</span>
                         </div>
                      </div>
                   </div>
                </div>
              </div>
            )}

            {adminViewMode === 'cost' && (
              <div className="space-y-6">
                 <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm animate-in fade-in">
                    <p className="text-center text-[10px] font-semibold text-gray-400 mb-4 uppercase tracking-widest">* 날짜를 클릭하여 상세 비용을 확인 및 등록하세요.</p>
                    <div className="grid grid-cols-7 gap-1 text-center mb-3 text-[12px] font-semibold text-gray-400 uppercase tracking-widest">
                       {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=><div key={d}>{d}</div>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1">{renderCostCalendar()}</div>
                 </div>

                 {/* 비용 항목별 비교 분석 패널 */}
                 <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                      <PieChart className="text-gray-500" size={20}/>
                      비용 분석 <span className="text-xs font-semibold text-gray-400 font-normal ml-1">(총 100% 기준)</span>
                    </h3>
                    <div className="space-y-4">
                        {monthlyCosts.categoryBreakdown.map((item, idx) => (
                            <div key={idx} className="flex flex-col gap-1.5">
                                <div className="flex justify-between items-end text-sm text-gray-700">
                                    <span className="flex items-center gap-2 font-medium">
                                      <span className="w-2 h-2 rounded-full bg-gray-400 block"></span>
                                      {item.category}
                                    </span>
                                    <div className="text-right">
                                      <span className="text-base font-bold text-gray-900 block leading-none">{item.amount.toLocaleString()}원</span>
                                      <span className="text-[10px] text-gray-500 uppercase font-semibold">{item.percentage}% 비중</span>
                                    </div>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                                    <div className="bg-gray-900 h-2 rounded-full transition-all duration-1000 ease-out" style={{ width: `${item.percentage}%` }}></div>
                                </div>
                            </div>
                        ))}
                        {monthlyCosts.categoryBreakdown.length === 0 && (
                            <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                              <p className="text-gray-500 font-medium text-sm">이번 달에 발생한 비용 내역이 없습니다.</p>
                            </div>
                        )}
                    </div>
                 </div>

                 {/* 월 총 비용 및 순수익 요약 대시보드 */}
                 <div className="bg-gray-900 p-8 rounded-2xl text-white shadow-md flex flex-col space-y-6 border border-gray-800 animate-in slide-in-from-bottom-4">
                    <div className="flex flex-col items-center justify-center space-y-2 pb-6 border-b border-gray-800">
                       <div className="flex items-center gap-2 bg-gray-800 px-4 py-1.5 rounded-full border border-gray-700">
                          <Wallet size={14} className="text-gray-400"/>
                          <span className="text-[10px] text-gray-300 uppercase tracking-widest">이번 달 총 발생 비용</span>
                       </div>
                       <div className="text-center flex flex-col items-center gap-1">
                          <span className="text-4xl font-bold tracking-tight">{monthlyCosts.grandTotal.toLocaleString()}원</span>
                          <span className="text-sm font-medium text-gray-400">(매출 대비 {monthlyCosts.costPercentage}%)</span>
                       </div>
                    </div>
                    
                    <div className="flex flex-col gap-4">
                       <div className="flex items-center gap-2">
                         <TrendingUp size={16} className="text-gray-400" />
                         <h3 className="text-sm font-semibold text-gray-300">이번 달 예상 영업이익 요약</h3>
                       </div>
                       <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
                          <div className="w-full flex justify-between items-center bg-gray-800 px-4 py-3 rounded-lg border border-gray-700">
                             <span className="text-xs text-gray-400">매출</span>
                             <span className="text-base font-bold">{monthlyStats.total.toLocaleString()}원</span>
                          </div>
                          <span className="text-gray-600 font-bold">-</span>
                          <div className="w-full flex justify-between items-center bg-gray-800 px-4 py-3 rounded-lg border border-gray-700">
                             <span className="text-xs text-gray-400">수수료(40%)</span>
                             <span className="text-base font-bold">{(monthlyStats.total * 0.4).toLocaleString()}원</span>
                          </div>
                          <span className="text-gray-600 font-bold">-</span>
                          <div className="w-full flex justify-between items-center bg-gray-800 px-4 py-3 rounded-lg border border-gray-700">
                             <span className="text-xs text-gray-400">비용</span>
                             <span className="text-base font-bold">{monthlyCosts.grandTotal.toLocaleString()}원</span>
                          </div>
                          <span className="text-gray-600 font-bold">=</span>
                          <div className="w-full flex justify-between items-center bg-indigo-50 text-indigo-900 px-4 py-3 rounded-lg border border-indigo-200">
                             <span className="text-xs font-bold text-indigo-700">영업이익</span>
                             <span className="text-lg font-black">
                                {(monthlyStats.total - (monthlyStats.total * 0.4) - monthlyCosts.grandTotal).toLocaleString()}원
                                {/* 수정 1: 영업이익이 매출에서 차지하는 비중 괄호로 추가 */}
                                <span className="text-sm font-semibold text-indigo-500 ml-1">
                                   ({monthlyStats.total > 0 ? (((monthlyStats.total - (monthlyStats.total * 0.4) - monthlyCosts.grandTotal) / monthlyStats.total) * 100).toFixed(1) : 0}%)
                                </span>
                             </span>
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
            )}

            {adminViewMode === 'labor' && (
              <div className="space-y-6 animate-in fade-in">
                 <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                   <h4 className="text-gray-800 text-sm font-bold flex items-center gap-2"><AlertCircle size={16}/> 근로 기준 및 4대보험 안내</h4>
                   <ul className="text-[11px] text-gray-600 space-y-1.5 list-disc pl-4 leading-relaxed">
                     <li>매니저가 1일 근무 시 <strong>실 근로시간은 10시간</strong> 기준입니다.</li>
                     <li><strong>주 15시간 이상(한 주에 2일 이상)</strong> 또는 <strong>월 60시간 이상(월 6일 이상)</strong> 근무 시 <strong>4대보험 전면 가입</strong> 대상입니다. (근로자 공제 약 9.72%, 사업주 부담 약 10.83%)</li>
                     <li>위 조건 미달 시에는 <strong>고용보험, 산재보험만 가입</strong>됩니다. (근로자 공제 고용보험 0.9%, 사업주 부담 2.01%, 산재는 사업주 전액)</li>
                     <li>예상 인건비는 <strong>1일 급여 + 보험료 + 식대(9,900원)</strong>가 합산됩니다.</li>
                   </ul>
                 </div>

                 <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-bold text-gray-900 border-l-4 border-gray-900 pl-3">매니저 명단 관리</h3>
                      <button onClick={() => { setShowManagerForm(v => !v); setNewManagerForm({ name: '', gender: '여', phone: '', availableDays: [], notes: '' }); }} className="flex items-center gap-1.5 px-4 py-2 bg-gray-900 text-white rounded-xl text-sm font-medium active:scale-95 transition-transform">
                        {showManagerForm ? <X size={15}/> : <UserPlus size={15}/>} {showManagerForm ? '취소' : '매니저 추가'}
                      </button>
                    </div>

                    {showManagerForm && (
                      <div className="bg-gray-50 rounded-2xl border border-gray-200 p-5 space-y-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">이름</label>
                          <input
                            type="text"
                            value={newManagerForm.name}
                            onChange={e => setNewManagerForm(f => ({ ...f, name: e.target.value }))}
                            placeholder="이름을 입력하세요"
                            autoFocus
                            className="w-full p-3 bg-white rounded-xl border border-gray-200 outline-none text-sm text-gray-900 focus:ring-1 ring-gray-400"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">성별</label>
                          <div className="flex gap-3">
                            {['여', '남'].map(g => (
                              <button key={g} onClick={() => setNewManagerForm(f => ({ ...f, gender: g }))}
                                className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${newManagerForm.gender === g ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200'}`}>
                                {g}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">전화번호</label>
                          <input
                            type="tel"
                            value={newManagerForm.phone}
                            onChange={e => setNewManagerForm(f => ({ ...f, phone: e.target.value }))}
                            placeholder="010-0000-0000"
                            className="w-full p-3 bg-white rounded-xl border border-gray-200 outline-none text-sm text-gray-900 focus:ring-1 ring-gray-400"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">주민등록번호</label>
                          <input
                            type="text"
                            value={newManagerForm.rrn}
                            onChange={e => setNewManagerForm(f => ({ ...f, rrn: e.target.value }))}
                            placeholder="000000-0000000"
                            className="w-full p-3 bg-white rounded-xl border border-gray-200 outline-none text-sm text-gray-900 focus:ring-1 ring-gray-400"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">시급 (원)</label>
                          <input
                            type="number"
                            value={newManagerForm.hourlyRate}
                            onChange={e => setNewManagerForm(f => ({ ...f, hourlyRate: e.target.value }))}
                            placeholder={`기본 ${HOURLY_RATE.toLocaleString()}원`}
                            className="w-full p-3 bg-white rounded-xl border border-gray-200 outline-none text-sm text-gray-900 focus:ring-1 ring-gray-400"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">근무가능 요일</label>
                          <div className="flex gap-2 flex-wrap">
                            {['월','화','수','목','금','토','일'].map(day => {
                              const checked = newManagerForm.availableDays.includes(day);
                              return (
                                <button key={day} onClick={() => setNewManagerForm(f => ({ ...f, availableDays: checked ? f.availableDays.filter(d => d !== day) : [...f.availableDays, day] }))}
                                  className={`w-10 h-10 rounded-xl text-sm font-bold border transition-all ${checked ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200'}`}>
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">기타 특이사항</label>
                          <textarea
                            value={newManagerForm.notes}
                            onChange={e => setNewManagerForm(f => ({ ...f, notes: e.target.value }))}
                            placeholder="특이사항을 입력하세요"
                            rows={3}
                            className="w-full p-3 bg-white rounded-xl border border-gray-200 outline-none text-sm text-gray-900 focus:ring-1 ring-gray-400 resize-none"
                          />
                        </div>
                        <button onClick={handleAddManager} disabled={!newManagerForm.name.trim()}
                          className="w-full py-3 bg-gray-900 text-white rounded-xl text-sm font-bold disabled:opacity-40 active:scale-95 transition-all">
                          등록하기
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                       {activeDefaults.map(m => (
                          <div key={m} className={`rounded-xl border ${getManagerColor(m)}`}>
                            {editStaticRrnName === m ? (
                              <div className="p-3 flex items-center gap-2">
                                <span className="font-bold text-sm shrink-0">{m}</span>
                                <input
                                  type="text" value={staticRrnInput}
                                  onChange={e => setStaticRrnInput(e.target.value)}
                                  placeholder="000000-0000000"
                                  autoFocus
                                  className="flex-1 px-2 py-1 bg-white rounded-lg border border-gray-300 outline-none text-xs focus:ring-1 ring-gray-400"
                                />
                                <button onClick={() => handleSaveStaticRrn(m, staticRrnInput)} className="px-2 py-1 bg-gray-900 text-white rounded-lg text-xs font-bold">저장</button>
                                <button onClick={() => { setEditStaticRrnName(null); setStaticRrnInput(''); }} className="px-2 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs">취소</button>
                              </div>
                            ) : (
                              <div className="flex justify-between items-center p-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-current opacity-70"></div>
                                  <div>
                                    <span className="font-bold text-sm">{m} <span className="text-[9px] opacity-60 ml-1 font-normal">(기본)</span></span>
                                    {staticRrns[m] && <div className="text-[11px] opacity-60 mt-0.5">{staticRrns[m]}</div>}
                                  </div>
                                </div>
                                <div className="flex gap-0.5">
                                  <button onClick={() => { setEditStaticRrnName(m); setStaticRrnInput(staticRrns[m] || ''); }} className="p-1.5 opacity-50 hover:opacity-100 transition-opacity"><Edit2 size={13}/></button>
                                  <button onClick={()=>handleRemoveDefaultManager(m)} className="p-1.5 opacity-50 hover:opacity-100 transition-opacity"><UserMinus size={14}/></button>
                                </div>
                              </div>
                            )}
                          </div>
                       ))}
                       {dbManagers.map(m => (
                          <div key={m.id} className={`rounded-xl border ${getManagerColor(m.name)}`}>
                            {editManagerId === m.id ? (
                              <div className="p-3 space-y-3">
                                <div className="font-bold text-sm mb-1">{m.name} {m.gender && <span className="text-[10px] font-normal opacity-60">{m.gender}</span>}</div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">전화번호</label>
                                  <input type="tel" value={editManagerData.phone} onChange={e => setEditManagerData(d => ({ ...d, phone: e.target.value }))} placeholder="010-0000-0000" className="w-full p-2 bg-white rounded-lg border border-gray-200 outline-none text-xs text-gray-900 focus:ring-1 ring-gray-400" />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">주민등록번호</label>
                                  <input type="text" value={editManagerData.rrn} onChange={e => setEditManagerData(d => ({ ...d, rrn: e.target.value }))} placeholder="000000-0000000" className="w-full p-2 bg-white rounded-lg border border-gray-200 outline-none text-xs text-gray-900 focus:ring-1 ring-gray-400" />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">시급 (원)</label>
                                  <input type="number" value={editManagerData.hourlyRate} onChange={e => setEditManagerData(d => ({ ...d, hourlyRate: e.target.value }))} placeholder={`기본 ${HOURLY_RATE.toLocaleString()}원`} className="w-full p-2 bg-white rounded-lg border border-gray-200 outline-none text-xs text-gray-900 focus:ring-1 ring-gray-400" />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">근무가능 요일</label>
                                  <div className="flex gap-1.5 flex-wrap">
                                    {['월','화','수','목','금','토','일'].map(day => {
                                      const checked = editManagerData.availableDays.includes(day);
                                      return (
                                        <button key={day} onClick={() => setEditManagerData(d => ({ ...d, availableDays: checked ? d.availableDays.filter(x => x !== day) : [...d.availableDays, day] }))}
                                          className={`w-8 h-8 rounded-lg text-xs font-bold border transition-all ${checked ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200'}`}>
                                          {day}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">특이사항</label>
                                  <textarea value={editManagerData.notes} onChange={e => setEditManagerData(d => ({ ...d, notes: e.target.value }))} placeholder="특이사항을 입력하세요" rows={2} className="w-full p-2 bg-white rounded-lg border border-gray-200 outline-none text-xs text-gray-900 focus:ring-1 ring-gray-400 resize-none" />
                                </div>
                                <div className="flex gap-2">
                                  <button onClick={handleUpdateManager} className="flex-1 py-2 bg-gray-900 text-white rounded-lg text-xs font-bold active:scale-95 transition-all">저장</button>
                                  <button onClick={() => setEditManagerId(null)} className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold active:scale-95 transition-all">취소</button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex justify-between items-start p-3">
                                <div className="flex items-start gap-2 flex-1 min-w-0">
                                  <div className="w-2 h-2 rounded-full bg-current opacity-70 mt-1.5 shrink-0"></div>
                                  <div className="min-w-0">
                                    <div className="font-bold text-sm">{m.name} {m.gender && <span className="text-[10px] font-normal opacity-60">{m.gender}</span>}</div>
                                    {m.phone && <div className="text-[11px] opacity-60 mt-0.5">{m.phone}</div>}
                                    {m.rrn && <div className="text-[11px] opacity-60 mt-0.5">{m.rrn}</div>}
                                    {m.hourlyRate > 0 && <div className="text-[11px] opacity-60">시급 {Number(m.hourlyRate).toLocaleString()}원</div>}
                                    {m.availableDays?.length > 0 && <div className="text-[11px] opacity-60">{m.availableDays.join(' ')} 가능</div>}
                                    {m.notes && <div className="text-[11px] opacity-50 truncate mt-0.5">{m.notes}</div>}
                                  </div>
                                </div>
                                <div className="flex gap-0.5 shrink-0">
                                  <button onClick={() => { setEditManagerId(m.id); setEditManagerData({ phone: m.phone || '', rrn: m.rrn || '', availableDays: m.availableDays || [], notes: m.notes || '', hourlyRate: m.hourlyRate || '' }); }} className="p-1.5 opacity-50 hover:opacity-100 transition-opacity"><Edit2 size={13}/></button>
                                  <button onClick={()=>handleRemoveManager(m.id)} className="p-1.5 opacity-50 hover:opacity-100 transition-opacity"><UserMinus size={14}/></button>
                                </div>
                              </div>
                            )}
                          </div>
                       ))}
                    </div>
                 </div>

                 <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-8 mt-6">
                    <div className="flex items-center gap-2 border-l-4 border-gray-900 pl-3">
                       <CalendarDays size={18} className="text-gray-600"/>
                       <h3 className="text-lg font-bold text-gray-900">근무자 스케쥴 관리</h3>
                    </div>

                    <div className="bg-gray-900 p-6 rounded-2xl text-white shadow-sm space-y-4">
                      <div className="text-center space-y-1">
                        <p className="text-gray-400 text-[10px] font-semibold uppercase tracking-widest flex items-center justify-center gap-1">
                           이번 달 총 예상 인건비
                        </p>
                        <p className="text-3xl font-bold tracking-tight">{scheduleStats.grandTotalLaborCost.toLocaleString()}원</p>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-4 border-t border-gray-800">
                        <div className="text-center">
                          <p className="text-[9px] text-gray-400 mb-0.5">총 예상 급여</p>
                          <p className="text-sm font-semibold">{scheduleStats.grandTotalWage.toLocaleString()}원</p>
                        </div>
                        <div className="text-center border-x border-gray-800">
                          <p className="text-[9px] text-gray-400 mb-0.5">총 보험료</p>
                          <p className="text-sm font-semibold">{scheduleStats.grandTotalInsurance.toLocaleString()}원</p>
                        </div>
                        <div className="text-center">
                          <p className="text-[9px] text-gray-400 mb-0.5">총 식대</p>
                          <p className="text-sm font-semibold">{scheduleStats.grandTotalMeal.toLocaleString()}원</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-red-700 flex items-center gap-1">상행선 스케쥴 <ArrowUp size={16} className="text-red-500" style={{transform:'rotate(20deg)'}}/></h4>
                      <div className="bg-red-50 p-3 rounded-xl border border-red-100">
                        <div className="grid grid-cols-7 gap-1 text-center mb-2 text-[9px] font-semibold text-gray-400">
                          {['SUN','MON','TUE','WED','THU','FRI','SAT'].map(d=><div key={d}>{d}</div>)}
                        </div>
                        <div className="grid grid-cols-7 gap-1">{renderScheduleCalendar('상행선')}</div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-blue-700 flex items-center gap-1">하행선 스케쥴 <ArrowDown size={16} className="text-blue-500" style={{transform:'rotate(20deg)'}}/></h4>
                      <div className="bg-blue-50 p-3 rounded-xl border border-blue-100">
                        <div className="grid grid-cols-7 gap-1 text-center mb-2 text-[9px] font-semibold text-gray-400">
                          {['SUN','MON','TUE','WED','THU','FRI','SAT'].map(d=><div key={d}>{d}</div>)}
                        </div>
                        <div className="grid grid-cols-7 gap-1">{renderScheduleCalendar('하행선')}</div>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-gray-100 space-y-4">
                      <h4 className="text-sm font-bold text-gray-800">매니저별 예상 급여 명세</h4>
                      <div className="flex flex-col gap-3">
                        {Object.entries(scheduleStats.managerMonthlyStats).filter(([_, s]) => s.totalDays > 0).sort((a, b) => b[1].totalDays - a[1].totalDays).length > 0 ? (
                           Object.entries(scheduleStats.managerMonthlyStats)
                             .filter(([_, stats]) => stats.totalDays > 0)
                             .sort((a, b) => b[1].totalDays - a[1].totalDays)
                             .map(([mgr, stats]) => {
                                return (
                                   <div key={mgr} className="p-4 rounded-xl border border-gray-200 bg-gray-50 flex flex-col gap-3">
                                      <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                                        <span className={`text-sm font-bold px-2 py-1 rounded-md ${getManagerColor(mgr)}`}>{mgr} 매니저</span>
                                        <div className="flex items-center gap-1.5">
                                           <span className="bg-white px-2 py-0.5 rounded text-[9px] font-semibold border border-gray-200 text-gray-600 flex items-center gap-1">
                                             총 {stats.totalDays}일 (
                                             <span className="text-red-500 font-bold flex items-center">상:{stats.sangDays}<ArrowUp size={8} style={{transform:'rotate(20deg)'}}/></span> / 
                                             <span className="text-blue-500 font-bold flex items-center">하:{stats.haDays}<ArrowDown size={8} style={{transform:'rotate(20deg)'}}/></span>
                                             )
                                           </span>
                                           {stats.insuranceType === 'FULL' ? (
                                              <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded text-[9px] font-semibold">4대보험 가입</span>
                                           ) : (
                                              <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded text-[9px] font-semibold">고용/산재 가입</span>
                                           )}
                                        </div>
                                      </div>
                                      <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                                        <div className="flex justify-between"><span>기본 급여</span><span className="font-semibold text-gray-900">{stats.totalWage.toLocaleString()}원</span></div>
                                        <div className="flex justify-between"><span>식대 합계</span><span className="font-semibold text-gray-900">{stats.totalMeal.toLocaleString()}원</span></div>
                                        <div className="flex justify-between col-span-2">
                                          <span>{stats.insuranceType === 'FULL' ? '사업주 부담 보험료' : '사업주 부담 보험료'}</span>
                                          <span className="font-semibold text-gray-900">{stats.totalInsurance.toLocaleString()}원</span>
                                        </div>
                                      </div>
                                      <div className="bg-white p-2.5 rounded-lg border border-gray-200 flex justify-between items-center mt-1">
                                        <span className="text-[11px] font-semibold text-gray-500">인건비 총합</span>
                                        <span className="text-base font-bold text-gray-900">{stats.totalCost.toLocaleString()}원</span>
                                      </div>
                                   </div>
                                );
                             })
                        ) : (
                          <span className="text-xs text-gray-400 px-1">배정된 근무자가 없습니다.</span>
                        )}
                      </div>
                    </div>
                    <div className="pt-4 border-t border-gray-100 flex justify-end">
                      <button onClick={downloadWageCSV} className="bg-gray-900 text-white px-5 py-3 rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-gray-800 active:scale-95 shadow-sm transition-all"><FileSpreadsheet size={18}/> 엑셀(CSV) 다운로드</button>
                    </div>
                 </div>
              </div>
            )}

            {adminViewMode === 'inventory' && (
              <div className="space-y-6 animate-in fade-in">
                 {/* ── 뻥튀기 재료 재고 ── */}
                 <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                      <h3 className="text-lg font-bold text-gray-900 border-l-4 border-gray-900 pl-3">뻥튀기 재료 재고</h3>
                      <span className="text-[10px] text-gray-400">* 빵끈/비닐은 매출 기반 자동 차감</span>
                    </div>
                    {/* 재고 카드 3종 */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                       {/* 뻥쌀 */}
                       <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex flex-col space-y-1.5">
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">뻥쌀</span>
                          <span className="text-2xl font-bold text-gray-900 tracking-tight">
                            {currentStock.riceKg >= 0
                              ? `${Math.floor(currentStock.riceKg / 20)}박스 ${(currentStock.riceKg % 20).toFixed(1).replace(/\.0$/, '')}kg`
                              : `${currentStock.riceKg.toFixed(1)}kg`}
                          </span>
                          <div className="text-[9px] text-gray-400 space-y-0.5 border-t border-gray-200 pt-2 mt-1">
                            <div className="flex justify-between"><span>총 입고</span><span className="font-semibold text-gray-600">{currentStock.totalRiceIn.toFixed(1)}kg</span></div>
                            <div className="flex justify-between"><span>누적 사용</span><span className="font-semibold text-red-500">-{currentStock.usedRice.toFixed(1)}kg</span></div>
                          </div>
                          <span className="text-[10px] text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200 text-center">일 평균 {averagesSinceMay2026.rice}kg</span>
                          <div className="text-center">
                             <span className="text-[9px] text-gray-400">잔여 {remainingDaysThisMonth}일 필요량 </span>
                             <span className="text-xs font-bold text-gray-700">{(averagesSinceMay2026.rice * remainingDaysThisMonth).toFixed(1)}kg</span>
                          </div>
                       </div>
                       {/* 빵끈 */}
                       <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex flex-col space-y-1.5">
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">빵끈</span>
                          <span className="text-2xl font-bold text-gray-900 tracking-tight">{currentStock.tie.toLocaleString()}<span className="text-xs ml-0.5 font-normal text-gray-500">개</span></span>
                          <div className="text-[9px] text-gray-400 space-y-0.5 border-t border-gray-200 pt-2 mt-1">
                            <div className="flex justify-between"><span>총 입고</span><span className="font-semibold text-gray-600">{currentStock.totalTieIn.toLocaleString()}개</span></div>
                            <div className="flex justify-between"><span>누적 사용</span><span className="font-semibold text-red-500">-{currentStock.usedTieAndBag.toLocaleString()}개</span></div>
                          </div>
                          <span className="text-[10px] text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200 text-center">일 평균 {averagesSinceMay2026.tie}개</span>
                          <div className="text-center">
                             <span className="text-[9px] text-gray-400">잔여 {remainingDaysThisMonth}일 필요량 </span>
                             <span className="text-xs font-bold text-gray-700">{(averagesSinceMay2026.tie * remainingDaysThisMonth).toLocaleString()}개</span>
                          </div>
                       </div>
                       {/* 포장 비닐 */}
                       <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex flex-col space-y-1.5">
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">포장 비닐</span>
                          <span className="text-2xl font-bold text-gray-900 tracking-tight">{currentStock.bag.toLocaleString()}<span className="text-xs ml-0.5 font-normal text-gray-500">개</span></span>
                          <div className="text-[9px] text-gray-400 space-y-0.5 border-t border-gray-200 pt-2 mt-1">
                            <div className="flex justify-between"><span>총 입고</span><span className="font-semibold text-gray-600">{currentStock.totalBagIn.toLocaleString()}개</span></div>
                            <div className="flex justify-between"><span>누적 사용</span><span className="font-semibold text-red-500">-{currentStock.usedTieAndBag.toLocaleString()}개</span></div>
                          </div>
                          <span className="text-[10px] text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200 text-center">일 평균 {averagesSinceMay2026.bag}개</span>
                          <div className="text-center">
                             <span className="text-[9px] text-gray-400">잔여 {remainingDaysThisMonth}일 필요량 </span>
                             <span className="text-xs font-bold text-gray-700">{(averagesSinceMay2026.bag * remainingDaysThisMonth).toLocaleString()}개</span>
                          </div>
                       </div>
                    </div>
                    {/* 입출고 폼 */}
                    <div className="space-y-3 border-t border-gray-100 pt-4">
                      <h4 className="text-sm font-bold text-gray-700">뻥튀기 재료 입출고 기록</h4>
                      <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                          <select value={adjustType} onChange={e=>setAdjustType(e.target.value)} className="w-1/3 p-3 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-none text-gray-800">
                            <option value="rice">뻥쌀 (kg)</option>
                            <option value="tie">빵끈 (개)</option>
                            <option value="bag">포장 비닐 (개)</option>
                          </select>
                          <input type="number" value={adjustAmount} onChange={e=>setAdjustAmount(e.target.value)} placeholder="수량" className="w-2/3 p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-right text-gray-900 focus:ring-2 ring-gray-200" />
                        </div>
                        <input type="text" value={formatComma(adjustPrice)} onChange={e=>setAdjustPrice(parseComma(e.target.value))} placeholder="비용(금액) 입력 (선택, 원)" className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-right text-gray-900 text-sm focus:ring-2 ring-gray-200" />
                      </div>
                      <div className="flex gap-2">
                        <button onClick={()=>handleAdjustInventory(true)} className="flex-1 py-3 bg-gray-800 hover:bg-gray-900 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-1"><PlusCircle size={16}/> 입고</button>
                        <button onClick={()=>handleAdjustInventory(false)} className="flex-1 py-3 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-1"><MinusCircle size={16}/> 출고</button>
                      </div>
                    </div>
                 </div>

                 {/* ── 동결건조칩 재고 ── */}
                 <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                      <h3 className="text-lg font-bold text-gray-900 border-l-4 border-emerald-500 pl-3">동결건조칩 재고</h3>
                    </div>
                    {/* 종합 재고 */}
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-widest">종합 (전체 합계)</p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {CHIP_FLAVORS.map(f => {
                          const stock = Number(chipStock[f]) || 0;
                          return (
                            <div key={f} className={`p-2 rounded-lg border flex flex-col items-center gap-0.5 ${stock <= 0 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                              <span className="text-[9px] font-semibold text-gray-600 text-center leading-tight">{f}</span>
                              <span className={`text-base font-bold ${stock <= 0 ? 'text-red-600' : 'text-gray-900'}`}>{stock}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {/* 장소별 재고 */}
                    {[['창고', chipStockWarehouse], ['세종방향', chipStockSejong], ['포천방향', chipStockPocheon]].map(([label, stocks]) => (
                      <div key={label} className="border-t border-gray-100 pt-3">
                        <p className="text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-widest">{label}</p>
                        <div className="grid grid-cols-4 gap-1.5">
                          {CHIP_FLAVORS.map(f => {
                            const s = Number(stocks[f]) || 0;
                            return (
                              <div key={f} className={`p-2 rounded-lg border flex flex-col items-center gap-0.5 ${s <= 0 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-100'}`}>
                                <span className="text-[9px] font-semibold text-gray-500 text-center leading-tight">{f}</span>
                                <span className={`text-base font-bold ${s <= 0 ? 'text-red-500' : 'text-gray-800'}`}>{s}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    {/* 입고 폼 (창고로) */}
                    <div className="space-y-3 border-t border-gray-100 pt-4">
                      <h4 className="text-sm font-bold text-gray-700">재고 입고 → 창고</h4>
                      <p className="text-[10px] text-gray-400">외부에서 납품받은 물량을 창고에 등록합니다.</p>
                      <div className="flex gap-2">
                        <select value={chipRestockFlavor} onChange={e=>setChipRestockFlavor(e.target.value)} className="flex-1 p-3 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-none text-gray-800">
                          {CHIP_FLAVORS.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                        <input type="number" inputMode="numeric" value={chipRestockAmount} onChange={e=>setChipRestockAmount(e.target.value)} placeholder="수량 (개)" className="w-28 p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-right text-gray-900 focus:ring-2 ring-gray-300" />
                      </div>
                      <button onClick={handleChipRestock} className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-1.5"><PlusCircle size={16}/> 창고 입고 등록</button>
                    </div>
                    {/* 재고 차감 폼 */}
                    <div className="space-y-3 border-t border-gray-100 pt-4">
                      <h4 className="text-sm font-bold text-gray-700">재고 차감</h4>
                      <p className="text-[10px] text-gray-400">잘못 등록하거나 불량이 발생한 재고를 차감합니다.</p>
                      <div className="grid grid-cols-3 gap-2">
                        {['창고','세종방향','포천방향'].map(d => (
                          <button key={d} onClick={()=>setChipDeductLoc(d)}
                            className={`py-2 rounded-xl text-xs font-bold border transition-all ${chipDeductLoc===d?'bg-red-600 text-white border-red-600':'bg-gray-50 border-gray-200 text-gray-600'}`}>
                            {d}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <select value={chipDeductFlavor} onChange={e=>setChipDeductFlavor(e.target.value)} className="flex-1 p-3 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-none text-gray-800">
                          {CHIP_FLAVORS.map(f => {
                            const stockMap = { '창고': chipStockWarehouse, '세종방향': chipStockSejong, '포천방향': chipStockPocheon };
                            const avail = Number(stockMap[chipDeductLoc]?.[f]) || 0;
                            return <option key={f} value={f}>{f} (재고: {avail}개)</option>;
                          })}
                        </select>
                        <input type="number" inputMode="numeric" value={chipDeductAmount} onChange={e=>setChipDeductAmount(e.target.value)} placeholder="수량" className="w-24 p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-right text-gray-900 focus:ring-2 ring-red-200" />
                      </div>
                      <select value={chipDeductReason} onChange={e=>setChipDeductReason(e.target.value)} className="w-full p-3 bg-red-50 rounded-xl border border-red-100 text-sm outline-none text-red-800">
                        <option value="잘못등록">잘못 등록</option>
                        <option value="불량">불량</option>
                        <option value="분실">분실</option>
                        <option value="기타">기타</option>
                      </select>
                      <button onClick={handleChipDeduct} className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-1.5"><MinusCircle size={16}/> [{chipDeductLoc}] {chipDeductReason} 차감</button>
                    </div>
                    {/* 재고 이동 폼 */}
                    <div className="space-y-3 border-t border-gray-100 pt-4">
                      <h4 className="text-sm font-bold text-gray-700">재고 이동</h4>
                      <div className="flex items-center gap-2">
                        <select value={chipTransferFrom} onChange={e=>{setChipTransferFrom(e.target.value);}} className="flex-1 p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-none text-gray-800">
                          {['창고','세종방향','포천방향'].map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                        <span className="text-gray-400 font-bold shrink-0">→</span>
                        <select value={chipTransferTo} onChange={e=>setChipTransferTo(e.target.value)} className="flex-1 p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-none text-gray-800">
                          {['창고','세종방향','포천방향'].map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <select value={chipTransferFlavor} onChange={e=>setChipTransferFlavor(e.target.value)} className="flex-1 p-3 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-none text-gray-800">
                          {CHIP_FLAVORS.map(f => {
                            const stockMap = { '창고': chipStockWarehouse, '세종방향': chipStockSejong, '포천방향': chipStockPocheon };
                            const avail = Number(stockMap[chipTransferFrom]?.[f]) || 0;
                            return <option key={f} value={f}>{f} (재고: {avail}개)</option>;
                          })}
                        </select>
                        <input type="number" inputMode="numeric" value={chipTransferAmount} onChange={e=>setChipTransferAmount(e.target.value)} placeholder="수량 (개)" className="w-28 p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-right text-gray-900 focus:ring-2 ring-gray-300" />
                      </div>
                      <button onClick={handleChipTransfer} className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-1.5"><ArrowDown size={16}/> [{chipTransferFrom} → {chipTransferTo}] 이동 등록</button>
                    </div>
                 </div>

                 {/* ── 동결건조칩 판매 이력 ── */}
                 <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                   <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                     <h3 className="text-lg font-bold text-gray-900 border-l-4 border-blue-400 pl-3">동결건조칩 판매 이력</h3>
                   </div>
                   <div className="flex gap-2 items-center">
                     <input type="date" value={chipSalesDate}
                       onChange={e => { setChipSalesDate(e.target.value); setChipSalesLog(null); }}
                       className="flex-1 p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-none text-gray-800 focus:ring-2 ring-gray-300" />
                     <button onClick={() => fetchChipSalesLog(chipSalesDate)}
                       className="px-4 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-semibold">조회</button>
                   </div>
                   {chipSalesLogLoading && <p className="text-center text-gray-400 text-xs py-4">불러오는 중...</p>}
                   {!chipSalesLogLoading && chipSalesLog !== null && (
                     (() => {
                       const rows = CHIP_FLAVORS.map(f => ({
                         f,
                         sejong: Number(chipSalesLog[`세종방향_${f}`]) || 0,
                         pocheon: Number(chipSalesLog[`포천방향_${f}`]) || 0,
                       })).filter(r => r.sejong > 0 || r.pocheon > 0);
                       const totalSejong = rows.reduce((s,r)=>s+r.sejong,0);
                       const totalPocheon = rows.reduce((s,r)=>s+r.pocheon,0);
                       if (rows.length === 0) return <p className="text-center text-gray-400 text-xs py-4">해당 날짜 판매 기록 없음</p>;
                       return (
                         <div className="overflow-x-auto">
                           <table className="w-full text-xs border-collapse">
                             <thead>
                               <tr className="bg-gray-50">
                                 <th className="text-left p-2 font-semibold text-gray-500 border-b border-gray-200">품목</th>
                                 <th className="text-center p-2 font-semibold text-gray-500 border-b border-gray-200">세종방향</th>
                                 <th className="text-center p-2 font-semibold text-gray-500 border-b border-gray-200">포천방향</th>
                                 <th className="text-center p-2 font-semibold text-gray-700 border-b border-gray-200">합계</th>
                               </tr>
                             </thead>
                             <tbody>
                               {rows.map(({f, sejong, pocheon}) => (
                                 <tr key={f} className="border-b border-gray-100 hover:bg-gray-50">
                                   <td className="p-2 font-medium text-gray-800">{f}{CHIP_TAXABLE.has(f) && <span className="ml-1 text-[9px] text-blue-500 font-bold">과세</span>}</td>
                                   <td className="p-2 text-center text-gray-700">{sejong > 0 ? sejong : '−'}</td>
                                   <td className="p-2 text-center text-gray-700">{pocheon > 0 ? pocheon : '−'}</td>
                                   <td className="p-2 text-center font-bold text-gray-900">{sejong+pocheon}</td>
                                 </tr>
                               ))}
                             </tbody>
                             <tfoot>
                               <tr className="bg-gray-50">
                                 <td className="p-2 font-bold text-gray-700">합계</td>
                                 <td className="p-2 text-center font-bold text-gray-900">{totalSejong}</td>
                                 <td className="p-2 text-center font-bold text-gray-900">{totalPocheon}</td>
                                 <td className="p-2 text-center font-black text-gray-900">{totalSejong+totalPocheon}</td>
                               </tr>
                             </tfoot>
                           </table>
                         </div>
                       );
                     })()
                   )}
                 </div>

                 {/* ── 동결건조칩 이동 기록 ── */}
                 <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                   <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                     <h3 className="text-lg font-bold text-gray-900 border-l-4 border-amber-400 pl-3">동결건조칩 이동 기록</h3>
                   </div>
                   <div className="flex gap-2 items-center">
                     <input type="date" value={chipMovementLogDate}
                       onChange={e => { setChipMovementLogDate(e.target.value); setChipMovementLog(null); }}
                       className="flex-1 p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-none text-gray-800 focus:ring-2 ring-gray-300" />
                     <button onClick={() => fetchChipMovementLog(chipMovementLogDate)}
                       className="px-4 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-semibold">조회</button>
                   </div>
                   {chipMovementLogLoading && <p className="text-center text-gray-400 text-xs py-4">불러오는 중...</p>}
                   {!chipMovementLogLoading && chipMovementLog !== null && (
                     chipMovementLog.length === 0
                       ? <p className="text-center text-gray-400 text-xs py-4">해당 날짜 이동 기록 없음</p>
                       : (
                         <div className="overflow-x-auto">
                           <table className="w-full text-xs border-collapse">
                             <thead>
                               <tr className="bg-gray-50">
                                 <th className="text-left p-2 font-semibold text-gray-500 border-b border-gray-200">시간</th>
                                 <th className="text-center p-2 font-semibold text-gray-500 border-b border-gray-200">출발</th>
                                 <th className="text-center p-2 font-semibold text-gray-500 border-b border-gray-200">도착</th>
                                 <th className="text-left p-2 font-semibold text-gray-500 border-b border-gray-200">품목</th>
                                 <th className="text-center p-2 font-semibold text-gray-700 border-b border-gray-200">수량</th>
                               </tr>
                             </thead>
                             <tbody>
                               {[...chipMovementLog].sort((a,b) => a.ts.localeCompare(b.ts)).map((entry, i) => (
                                 <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                                   <td className="p-2 font-mono text-gray-500 whitespace-nowrap">{entry.ts.slice(11,16)}</td>
                                   <td className="p-2 text-center text-gray-700">{entry.from}</td>
                                   <td className="p-2 text-center text-emerald-700 font-semibold">{entry.to}</td>
                                   <td className="p-2 text-gray-800">{entry.flavor}</td>
                                   <td className="p-2 text-center font-bold text-gray-900">{entry.qty}개</td>
                                 </tr>
                               ))}
                             </tbody>
                           </table>
                         </div>
                       )
                   )}
                 </div>

                 {/* ── 판매 랭킹 ── */}
                 <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                   <div className="border-b border-gray-100 pb-3">
                     <h3 className="text-lg font-bold text-gray-900 border-l-4 border-purple-400 pl-3">판매 랭킹</h3>
                     <p className="text-[10px] text-gray-400 mt-1 pl-3">
                       칩 카운트 페이지 판매 기록 누적 (원복 반영)
                       {chipSalesTotals?.first && ` · ${chipSalesTotals.first} ~ ${chipSalesTotals.last} · 판매일 ${chipSalesTotals.days}일`}
                     </p>
                   </div>
                   {chipSalesTotals === null ? (
                     <p className="text-center text-gray-400 text-xs py-4">불러오는 중...</p>
                   ) : (() => {
                     const ranked = CHIP_FLAVORS
                       .map(f => {
                         const { sejong, pocheon } = chipSalesTotals.totals[f];
                         return { f, sejong, pocheon, sold: sejong + pocheon, stock: Number(chipStock[f]) || 0 };
                       })
                       .sort((a, b) => b.sold - a.sold);
                     const top = Math.max(1, ...ranked.map(r => r.sold));
                     const totalSold = ranked.reduce((s, r) => s + r.sold, 0);
                     return (
                       <div className="space-y-1.5">
                         <div className="flex items-center gap-3 text-[10px] text-gray-400 font-semibold pb-1">
                           <span className="w-5 shrink-0" /><span className="w-16 shrink-0">품목</span><span className="flex-1" />
                           <span className="w-10 text-right shrink-0">판매</span>
                           <span className="w-[72px] text-right shrink-0">세종·포천</span>
                           <span className="w-10 text-right shrink-0">재고</span>
                         </div>
                         {ranked.map(({ f, sold, sejong, pocheon, stock }, i) => (
                           <div key={f} className="flex items-center gap-3 text-sm">
                             <span className={`w-5 text-right font-black text-xs shrink-0 ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-amber-600' : 'text-gray-300'}`}>{i + 1}</span>
                             <span className="w-16 font-semibold text-gray-800 shrink-0">{f}{CHIP_TAXABLE.has(f) && <span className="ml-0.5 text-[9px] text-blue-500 font-bold">과세</span>}</span>
                             <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden min-w-0">
                               <div className="h-full bg-gray-700 rounded-full" style={{width: `${Math.round(sold / top * 100)}%`}} />
                             </div>
                             <span className="text-xs font-bold text-gray-900 w-10 text-right shrink-0">{sold}개</span>
                             <span className="text-[10px] text-gray-400 w-[72px] text-right shrink-0">{sejong} · {pocheon}</span>
                             <span className={`text-[10px] w-10 text-right shrink-0 ${stock <= 0 ? 'text-red-500 font-bold' : 'text-gray-500'}`}>{stock}</span>
                           </div>
                         ))}
                         <div className="flex justify-between pt-2 mt-1 border-t border-gray-100 text-xs">
                           <span className="text-gray-500 font-semibold">합계</span>
                           <span className="font-bold text-gray-900">{totalSold.toLocaleString()}개 · {(totalSold * CHIP_UNIT_PRICE).toLocaleString()}원</span>
                         </div>
                       </div>
                     );
                   })()}
                 </div>

                 <div className="space-y-3 pt-4">
                    <div className="flex items-center gap-2 mb-2 px-1">
                       <History className="text-gray-600" size={18}/>
                       <h3 className="text-sm font-bold text-gray-800">상세 내역</h3>
                    </div>
                    {inventoryLogs.length === 0 ? (
                       <p className="text-center text-gray-400 py-6 text-xs bg-white rounded-xl border border-gray-200">기록이 없습니다.</p>
                    ) : (
                       inventoryLogs.map(log => (
                          <div key={log.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col">
                             {editLogId === log.id ? (
                                <div className="space-y-3">
                                   <div className="flex justify-between items-center">
                                     <span className="text-[10px] font-semibold text-gray-500">내역 수정</span>
                                     <span className="text-[9px] text-gray-400">{log.date}</span>
                                   </div>
                                   <div className="grid grid-cols-2 gap-2">
                                      <select value={editLogData.type} onChange={e=>setEditLogData({...editLogData, type: e.target.value})} className="p-2 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-800">
                                         <option value="rice">뻥쌀</option>
                                         <option value="tie">빵끈</option>
                                         <option value="bag">포장 비닐</option>
                                         <option value="corn">옥수수</option>
                                         <option value="oil">오일</option>
                                         <option value="sugar">카라멜슈가</option>
                                      </select>
                                      <select value={editLogData.action} onChange={e=>setEditLogData({...editLogData, action: e.target.value})} className="p-2 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-800">
                                         <option value="add">입고(+)</option>
                                         <option value="remove">출고(-)</option>
                                      </select>
                                      <div className="col-span-2 flex gap-2">
                                         <input type="number" value={editLogData.amount} onChange={e=>setEditLogData({...editLogData, amount: e.target.value})} className="flex-1 p-2 bg-gray-50 rounded-lg border border-gray-200 text-right text-xs" placeholder="수량" />
                                         <input type="text" value={formatComma(editLogData.priceStr)} onChange={e=>setEditLogData({...editLogData, priceStr: parseComma(e.target.value)})} className="flex-1 p-2 bg-gray-50 rounded-lg border border-gray-200 text-right text-xs" placeholder="금액" />
                                      </div>
                                   </div>
                                   <div className="flex gap-2">
                                      <button onClick={saveLogEdit} className="flex-1 bg-gray-800 text-white py-2 rounded-lg text-xs font-semibold">저장</button>
                                      <button onClick={()=>{setEditLogId(null); setEditLogData(null);}} className="flex-1 bg-white border border-gray-200 text-gray-600 py-2 rounded-lg text-xs font-semibold">취소</button>
                                   </div>
                                </div>
                             ) : (
                                <>
                                   <div className="flex justify-between items-start border-b border-gray-100 pb-2 mb-2">
                                      <div className="flex items-center">
                                         <span className={`px-2 py-0.5 rounded text-[9px] font-semibold mr-2 border ${log.action === 'add' ? 'bg-gray-50 border-gray-300 text-gray-700' : 'bg-white border-gray-200 text-gray-500'}`}>
                                            {log.action === 'add' ? '입고' : '출고'}
                                         </span>
                                         <span className="font-semibold text-sm text-gray-800">{inventoryTypeNames[log.type]}</span>
                                      </div>
                                      <div className="text-right">
                                         <span className="text-[9px] text-gray-400 block">{log.date}</span>
                                      </div>
                                   </div>
                                   <div className="flex justify-between items-end mb-3 px-1">
                                      <div>
                                         <span className="text-[9px] text-gray-400 font-semibold uppercase block">수량</span>
                                         <span className={`text-lg font-bold ${log.action === 'add' ? 'text-gray-900' : 'text-gray-600'}`}>
                                            {log.action === 'add' ? '+' : '-'}{log.amount.toLocaleString()} <span className="text-[10px] font-normal">{['rice','corn','oil','sugar'].includes(log.type) ? 'kg' : '개'}</span>
                                         </span>
                                      </div>
                                      <div className="text-right">
                                         <span className="text-[9px] text-gray-400 font-semibold uppercase block">금액</span>
                                         <span className="text-sm font-bold text-gray-800">{Number(log.price || 0).toLocaleString()}원</span>
                                      </div>
                                   </div>
                                   <div className="flex gap-2">
                                      <button onClick={()=>startEditLog(log)} className="flex-1 bg-gray-50 text-gray-600 py-2 rounded-lg border border-gray-200 text-[11px] font-semibold active:scale-95 flex items-center justify-center gap-1"><Edit2 size={12}/> 수정</button>
                                      <button onClick={()=>setDeleteConfirmId({ id: log.id, col: 'inventoryLogs' })} className="flex-1 bg-white border border-gray-200 text-gray-500 py-2 rounded-lg text-[11px] font-semibold active:scale-95 flex items-center justify-center gap-1"><Trash2 size={12}/> 삭제</button>
                                   </div>
                                </>
                             )}
                          </div>
                       ))
                    )}
                 </div>
              </div>
            )}

            {adminViewMode === 'list' && (
              <div className="space-y-4">
                <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
                  <button onClick={()=>setReportSubTab('closure')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${reportSubTab==='closure' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>마감 리포트</button>
                  <button onClick={()=>setReportSubTab('attendance')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${reportSubTab==='attendance' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>출근 리포트</button>
                </div>

                {reportSubTab === 'attendance' && (() => {
                  const selMonth = `${calendarDate.getFullYear()}-${String(calendarDate.getMonth()+1).padStart(2,'0')}`;
                  const monthAttendance = [...attendanceRecords]
                    .filter(a => a.date && a.date.startsWith(selMonth))
                    .sort((a,b) => b.timestamp.localeCompare(a.timestamp));
                  const signedContracts = monthAttendance.filter(a => a.contractSig);
                  return (
                  <div className="space-y-3">
                    {signedContracts.length > 0 && (
                      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                        <div className="flex justify-between items-center">
                          <h3 className="text-xs font-bold text-gray-800 flex items-center gap-1.5"><FileText size={13}/> 근로계약서 ({signedContracts.length}건)</h3>
                          <button
                            onClick={() => printMonthlyContracts(signedContracts.map(withWorkerInfo), '처인휴게소', CEO_SIGNATURE_URL)}
                            className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-[11px] font-bold flex items-center gap-1"
                          >
                            📋 월간 일괄 다운로드
                          </button>
                        </div>
                        <div className="space-y-2">
                          {signedContracts.map(a => (
                            <div key={a.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold shrink-0 ${getManagerColor(a.worker)}`}>{a.worker}</span>
                                <span className="text-xs font-semibold text-gray-800">{a.date}</span>
                                {a.workStart && a.workEnd && <span className="text-[10px] text-gray-400">{a.workStart}~{a.workEnd}</span>}
                              </div>
                              <button
                                onClick={() => printContract(withWorkerInfo(a), a.contractSig, '처인휴게소', CEO_SIGNATURE_URL)}
                                className="px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg text-[11px] font-bold shrink-0 ml-2 flex items-center gap-1"
                              >
                                📄 다운로드
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {monthAttendance.length === 0 ? (
                      <div className="text-center py-12 text-gray-400">
                        <UserPlus size={40} className="mx-auto mb-3 opacity-30"/>
                        <p className="text-sm font-medium">이 달 출근 기록이 없습니다</p>
                      </div>
                    ) : (
                      monthAttendance.map(a => (
                        <div key={a.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                          <div className="p-4 flex justify-between items-center">
                            <div>
                              <p className="text-[10px] text-gray-400 mb-0.5">{new Date(a.timestamp).toLocaleString('ko-KR')}</p>
                              <p className="text-base font-bold text-gray-900">{a.date}</p>
                              {a.location && <p className="text-xs text-gray-500 mt-0.5">{a.location}</p>}
                              {a.workStart && a.workEnd && <p className="text-[10px] text-gray-400 mt-0.5">{a.workStart} ~ {a.workEnd}</p>}
                            </div>
                            <div className="flex flex-col items-end gap-1.5">
                              <span className={`px-3 py-1 rounded border text-[10px] font-bold ${getManagerColor(a.worker)}`}>{a.worker}</span>
                              {a.contractSig
                                ? <span className="text-[9px] font-bold text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">계약서 서명완료</span>
                                : <span className="text-[9px] font-bold text-gray-400 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-full">계약서 미서명</span>
                              }
                            </div>
                          </div>
                          {a.photo && (
                            <div onClick={()=>setSelectedPhoto({url: a.photo, name: `출근 사진 - ${a.worker}`, date: a.date, worker: a.worker})} className="w-full aspect-video bg-gray-100 cursor-pointer overflow-hidden">
                              <img src={a.photo} alt="출근 사진" className="w-full h-full object-cover"/>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                  );
                })()}

                {reportSubTab === 'closure' && <div className="space-y-4">
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  <button onClick={()=>setFilterType('ALL')} className={`px-4 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all ${filterType==='ALL' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white border-gray-200 text-gray-500'}`}>전체</button>
                  {allManagers.map(name => (
                    <button key={name} onClick={()=>{setFilterType('WORKER');setFilterValue(name)}} className={`px-4 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all ${filterType==='WORKER' && filterValue===name ? 'bg-gray-900 text-white border-gray-900' : 'bg-white border-gray-200 text-gray-500'}`}>{name}</button>
                  ))}
                </div>

                {/* 누적 로스 배너 추가 */}
                <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex items-center gap-4 animate-in slide-in-from-top-2">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center shrink-0">
                      <TrendingUp className="text-red-500 w-6 h-6" />
                  </div>
                  <div>
                      <h3 className="text-xs font-bold text-gray-500 mb-1">이번 달 누적 로스 현황</h3>
                      <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-bold text-red-600">{monthlyStats.totalLoss.toLocaleString()}kg</span>
                          <span className="text-xs font-bold text-gray-400">/ 사용 {monthlyStats.totalRice.toLocaleString()}kg</span>
                      </div>
                      <div className="mt-1 inline-block bg-white px-2 py-0.5 rounded text-[10px] font-bold text-red-600 border border-red-200">
                          쌀 사용량 대비 로스율 : {monthlyStats.lossPercentage}%
                      </div>
                  </div>
                </div>

                {/* 이번 달 평균 현금 비율 */}
                <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 animate-in slide-in-from-top-2 space-y-3">
                  <h3 className="text-xs font-bold text-gray-500 flex items-center gap-1.5"><Percent size={12} className="text-emerald-500"/> 이번 달 평균 현금 비율</h3>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white p-3 rounded-lg border border-emerald-100 text-center">
                      <p className="text-[9px] text-gray-400 font-semibold mb-1">전체 평균</p>
                      <p className="text-xl font-bold text-gray-800">{monthlyStats.cashPercent}%</p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-red-100 text-center">
                      <p className="text-[9px] text-red-400 font-semibold mb-1 flex items-center justify-center gap-0.5">상행선 <ArrowUp size={8} className="text-red-400" style={{transform:'rotate(20deg)'}}/></p>
                      <p className="text-xl font-bold text-red-600">{monthlyStats.sangCashPercent}%</p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-blue-100 text-center">
                      <p className="text-[9px] text-blue-400 font-semibold mb-1 flex items-center justify-center gap-0.5">하행선 <ArrowDown size={8} className="text-blue-400" style={{transform:'rotate(20deg)'}}/></p>
                      <p className="text-xl font-bold text-blue-600">{monthlyStats.haCashPercent}%</p>
                    </div>
                  </div>

                  {monthlyStats.managerCashPercents.length > 0 && (
                    <div className="pt-3 border-t border-emerald-100 space-y-2">
                      <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest">매니저별 현금 비율</p>
                      {monthlyStats.managerCashPercents.map(m => {
                        const isMgrSuspicious = m.cashPercent <= Math.round(CASH_WARNING_THRESHOLD * 100) && m.total > 0;
                        const mgrSuspectedStolen = isMgrSuspicious ? Math.max(0, Math.round(normalCashRate * m.total) - m.cash) : 0;
                        return (
                          <div key={m.name} className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${getManagerColor(m.name)}`}>{m.name}</span>
                              <div className="flex-1 h-2 bg-white rounded-full overflow-hidden border border-emerald-100">
                                <div className={`h-full rounded-full transition-all duration-700 ${isMgrSuspicious ? 'bg-red-400' : 'bg-emerald-400'}`} style={{ width: `${m.cashPercent}%` }}/>
                              </div>
                              <span className={`text-xs font-bold w-9 text-right shrink-0 ${isMgrSuspicious ? 'text-red-600' : 'text-gray-700'}`}>{m.cashPercent}%</span>
                            </div>
                            {isMgrSuspicious && (
                              <div className="flex justify-between items-center bg-red-50 border border-red-100 rounded-lg px-2.5 py-1.5">
                                <span className="text-[9px] text-red-500 font-semibold flex items-center gap-1"><AlertCircle size={9}/> 삥땅 예상</span>
                                <span className="text-[11px] font-bold text-red-700">약 {mgrSuspectedStolen.toLocaleString()}원</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>


                {filteredReports.map(r => {
                  const cashRatio = Number(r.totalSales) > 0 ? Number(r.sales?.cash || 0) / Number(r.totalSales) : 1;
                  const isSuspicious = cashRatio <= CASH_WARNING_THRESHOLD && Number(r.totalSales) > 0;
                  const expectedCash = Math.round(normalCashRate * Number(r.totalSales));
                  const suspectedStolen = isSuspicious ? Math.max(0, expectedCash - Number(r.sales?.cash || 0)) : 0;
                  return (
                  <div key={r.id} className={`p-5 rounded-2xl border shadow-sm bg-white animate-in slide-in-from-bottom-4 ${isSuspicious ? 'border-red-300' : 'border-gray-200'}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-[10px] text-gray-400 mb-0.5">{new Date(r.timestamp).toLocaleString('ko-KR')}</p>
                        <p className="text-lg font-bold text-gray-900 flex items-center gap-1.5">
                           {r.date} | {r.location}
                           {r.location === '상행선' ? <ArrowUp size={18} className="text-red-500" style={{transform:'rotate(20deg)'}}/> : <ArrowDown size={18} className="text-blue-500" style={{transform:'rotate(20deg)'}}/>}
                        </p>
                        {r.workStart && r.workEnd && (
                          <p className="text-xs text-gray-500 mt-0.5 font-medium">🕐 {r.workStart} ~ {r.workEnd}</p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className={`px-3 py-1 rounded border text-[10px] font-bold ${getManagerColor(r.worker)}`}>{r.worker}</span>
                        {isSuspicious && <span className="text-[9px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full border border-red-200 flex items-center gap-0.5"><AlertCircle size={9}/> 삥땅 의심</span>}
                      </div>
                    </div>

                    {isSuspicious && (
                      <div className="mb-4 bg-red-50 border border-red-200 rounded-xl p-3 space-y-2">
                        <div className="flex items-center gap-1.5">
                          <AlertCircle size={14} className="text-red-500 shrink-0"/>
                          <span className="text-xs font-bold text-red-700">현금 신고 누락 의심</span>
                        </div>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-gray-500">신고 현금 비율</span>
                          <span className="font-bold text-red-600">{Math.round(cashRatio * 100)}% <span className="text-gray-400 font-normal">(기준 {Math.round(CASH_WARNING_THRESHOLD * 100)}% 미달)</span></span>
                        </div>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-gray-500">정상 평균 현금 비율</span>
                          <span className="font-bold text-gray-700">{Math.round(normalCashRate * 100)}%</span>
                        </div>
                        <div className="flex justify-between items-center bg-white border border-red-200 rounded-lg px-3 py-2">
                          <span className="text-[10px] font-semibold text-red-600">누락 예상 금액</span>
                          <span className="text-base font-black text-red-700">약 {suspectedStolen.toLocaleString()}원</span>
                        </div>
                        <p className="text-[9px] text-gray-400">* 정상 리포트 평균 현금 비율 {Math.round(normalCashRate * 100)}% 기준 역산</p>
                      </div>
                    )}

                    <div className="flex justify-between items-end pt-4 border-t border-gray-100">
                       <div className="flex flex-col gap-1">
                         <span className="text-[11px] text-gray-500 font-semibold">합계</span>
                         {Number(r.totalSales || 0) > 0 && (
                           <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border w-fit ${isSuspicious ? 'text-red-600 bg-red-50 border-red-200' : 'text-emerald-600 bg-emerald-50 border-emerald-200'}`}>
                             현금 {Math.round(cashRatio * 100)}%
                           </span>
                         )}
                         {(() => {
                           const chip = getReportChip(r);
                           return chip && chip.amount > 0 ? (
                             <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border w-fit text-orange-700 bg-orange-50 border-orange-200">
                               칩 {chip.free.approx || chip.tax.approx ? '약 ' : ''}{Math.round(chip.count)}개 · {chip.amount.toLocaleString()}원
                             </span>
                           ) : null;
                         })()}
                         {getReportTea(r).recorded && (
                           <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border w-fit ${getReportTea(r).count > 0 ? 'text-amber-800 bg-amber-50 border-amber-200' : 'text-gray-400 bg-gray-50 border-gray-200'}`}>
                             쌍화차 {getReportTea(r).count}개 · {getReportTea(r).amount.toLocaleString()}원
                           </span>
                         )}
                       </div>
                       <span className="text-2xl font-bold text-gray-900 tracking-tight">{Number(r.totalSales || 0).toLocaleString()}원</span>
                    </div>
                    <button onClick={()=>setExpandedReportId(expandedReportId === r.id ? null : r.id)} className="w-full mt-4 py-3 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl text-sm font-semibold flex items-center justify-center gap-1 hover:bg-gray-100 transition-colors">
                      {expandedReportId === r.id ? <ChevronUp size={16}/> : <ChevronDown size={16}/>} {expandedReportId === r.id ? '닫기' : '상세'}
                    </button>
                    {expandedReportId === r.id && (
                      <div className="mt-4 space-y-4 pt-4 border-t border-dashed border-gray-200 animate-in fade-in">
                         {editReportId === r.id ? (
                           <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-200">
                             <p className="text-[10px] text-gray-500 font-bold">수정 모드</p>
                             <div className="space-y-1.5">
                               <label className="text-[9px] text-gray-500 font-semibold">제출 매니저</label>
                               <div className="flex flex-wrap gap-1.5">
                                 {[...new Set([...allManagers, ...reports.map(r => r.worker).filter(Boolean)])].map(m => (
                                   <button key={m} type="button" onClick={() => setEditData({...editData, worker: m})}
                                     className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${editData.worker === m ? 'bg-gray-900 text-white border-gray-900' : getManagerColor(m)}`}>
                                     {m}
                                   </button>
                                 ))}
                               </div>
                               <p className="text-[9px] text-gray-400 pl-0.5">현재: <span className="font-bold text-gray-700">{editData.worker || '미지정'}</span></p>
                             </div>
                             <div className="space-y-1">
                               <label className="text-[9px] text-gray-500 font-semibold">보고 날짜</label>
                               <input type="date" value={editData.date || ''} onChange={e=>setEditData({...editData, date:e.target.value})} className="w-full p-2 bg-white rounded-lg border border-gray-200 text-xs" />
                             </div>
                             <div className="grid grid-cols-2 gap-2">
                               <div className="space-y-1">
                                 <label className="text-[9px] text-gray-500 font-semibold">현금</label>
                                 <input type="text" value={formatComma(editData.sales?.cash || '')} onChange={e=>setEditData({...editData, sales:{...(editData.sales || {}), cash:parseComma(e.target.value)}})} className="w-full p-2 bg-white rounded-lg border border-gray-200 text-right text-xs" />
                               </div>
                               <div className="space-y-1">
                                 <label className="text-[9px] text-gray-500 font-semibold">카드</label>
                                 <input type="text" value={formatComma(editData.sales?.card || '')} onChange={e=>setEditData({...editData, sales:{...(editData.sales || {}), card:parseComma(e.target.value)}})} className="w-full p-2 bg-white rounded-lg border border-gray-200 text-right text-xs" />
                               </div>
                             </div>
                             <div className="space-y-1">
                               <label className="text-[9px] text-gray-500 font-semibold">종료 매출</label>
                               <input type="text" value={formatComma(editData.sales?.finalPos || '')} onChange={e=>setEditData({...editData, sales:{...(editData.sales || {}), finalPos:parseComma(e.target.value)}})} className="w-full p-2 bg-white rounded-lg border border-gray-200 text-right text-xs" />
                             </div>
                             <div className="grid grid-cols-3 gap-2 mt-2">
                               <div className="space-y-1">
                                 <label className="text-[9px] text-gray-500 font-semibold">면세칩(개)</label>
                                 <input type="text" inputMode="numeric" value={editData._editChipFree ?? ''} onChange={e=>setEditData({...editData, _editChipFree: e.target.value.replace(/[^0-9]/g, '')})} placeholder="0" className="w-full p-2 bg-white rounded-lg border border-gray-200 text-xs text-right" />
                               </div>
                               <div className="space-y-1">
                                 <label className="text-[9px] text-blue-500 font-semibold">과세칩(개)</label>
                                 <input type="text" inputMode="numeric" value={editData._editChipTax ?? ''} onChange={e=>setEditData({...editData, _editChipTax: e.target.value.replace(/[^0-9]/g, '')})} placeholder="0" className="w-full p-2 bg-white rounded-lg border border-gray-200 text-xs text-right" />
                               </div>
                               <div className="space-y-1">
                                 <label className="text-[9px] text-amber-700 font-semibold">쌍화차(개)</label>
                                 <input type="text" inputMode="numeric" value={editData._editTea ?? ''} onChange={e=>setEditData({...editData, _editTea: e.target.value.replace(/[^0-9]/g, '')})} placeholder="0" className="w-full p-2 bg-white rounded-lg border border-gray-200 text-xs text-right" />
                               </div>
                             </div>
                             <div className="grid grid-cols-2 gap-2 mt-2">
                               <div className="space-y-1">
                                 <label className="text-[9px] text-gray-500 font-semibold">사용쌀(kg)</label>
                                 <input type="number" value={editData.inventory?.usedRice || ''} onChange={e=>setEditData({...editData, inventory:{...(editData.inventory || {}), usedRice:e.target.value}})} className="w-full p-2 bg-white rounded-lg border border-gray-200 text-right text-xs" />
                               </div>
                               <div className="space-y-1">
                                 <label className="text-[9px] text-gray-500 font-semibold">포장된 뻥튀기</label>
                                 <input type="number" value={editData.inventory?.stockCount || ''} onChange={e=>setEditData({...editData, inventory:{...(editData.inventory || {}), stockCount:e.target.value}})} className="w-full p-2 bg-white rounded-lg border border-gray-200 text-right text-xs" />
                               </div>
                               <div className="space-y-1 mt-1">
                                 <label className="text-[9px] text-red-500 font-semibold">로스(kg)</label>
                                 <input type="number" value={editData.inventory?.loss || ''} onChange={e=>setEditData({...editData, inventory:{...(editData.inventory || {}), loss:e.target.value}})} className="w-full p-2 bg-red-50 text-red-700 rounded-lg border border-red-200 text-right text-xs" />
                               </div>
                               <div className="space-y-1 mt-1">
                                 <label className="text-[9px] text-gray-500 font-semibold">원재료 재고(뻥쌀 Box)</label>
                                 <input 
                                    type="text" 
                                    value={editData.inventory?.remainingRiceBoxes || ''} 
                                    onChange={e=>setEditData({...editData, inventory:{...(editData.inventory || {}), remainingRiceBoxes: e.target.value}})} 
                                    className="w-full p-2 bg-white rounded-lg border border-gray-200 text-xs text-right"
                                    placeholder="자유롭게 입력 (예: 3박스 반)"
                                 />
                               </div>
                             </div>
                             <div className="space-y-1 mt-2">
                               <label className="text-[9px] text-gray-500 font-semibold">개선이 필요한 부분</label>
                               <textarea value={editData.notes || ''} onChange={e=>setEditData({...editData, notes:e.target.value})} className="w-full p-2 bg-white rounded-lg border border-gray-200 text-xs" rows={2} />
                             </div>
                             <div className="flex gap-2 pt-2">
                               <button onClick={saveEdit} className="flex-1 py-2 bg-gray-900 text-white rounded-lg text-xs font-semibold">저장</button>
                               <button onClick={()=>{setEditReportId(null);setEditData(null)}} className="px-4 py-2 bg-white border border-gray-300 text-gray-600 rounded-lg text-xs font-semibold">취소</button>
                             </div>
                           </div>
                         ) : (
                           <div className="space-y-4">
                             <div className="grid grid-cols-2 gap-3">
                                <div className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                                  <p className="text-[9px] text-gray-400 mb-1 font-semibold">매출 정보</p>
                                  <div className="flex justify-between text-xs text-gray-800 mb-0.5"><span>현금</span><span className="font-medium">{Number(r.sales?.cash || 0).toLocaleString()}원</span></div>
                                  <div className="flex justify-between text-xs text-gray-800 mb-0.5"><span>카드</span><span className="font-medium">{Number(r.sales?.card || 0).toLocaleString()}원</span></div>
                                </div>
                                <div className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                                  <p className="text-[9px] text-gray-400 mb-1 font-semibold">재고 정보</p>
                                  <div className="flex justify-between text-xs text-gray-800 mb-0.5"><span>쌀 사용량</span><span className="font-medium">{r.inventory?.usedRice || 0}kg</span></div>
                                  <div className="flex justify-between text-xs text-red-600 mb-0.5"><span>로스</span><span className="font-medium">{r.inventory?.loss || 0}kg</span></div>
                                  {r.inventory?.remainingRiceBoxes && <div className="flex justify-between text-xs text-gray-800 mb-0.5"><span>원재료 재고(뻥쌀 Box)</span><span className="font-medium">{r.inventory.remainingRiceBoxes}</span></div>}
                                  <div className="flex justify-between text-xs text-gray-800"><span>포장된 뻥튀기</span><span className="font-medium">{r.inventory?.stockCount || 0}봉투</span></div>
                                </div>
                             </div>

                             {(() => {
                               const chip = getReportChip(r);
                               const tea = getReportTea(r);
                               if (!chip && !tea.recorded) return null;
                               const total = Number(r.totalSales || 0);
                               const chipAmt = chip?.amount || 0;
                               return (
                                 <div className="bg-orange-50 p-3 rounded-xl border border-orange-200">
                                   <p className="text-[9px] text-orange-500 mb-1 font-semibold">동결건조칩 · 쌍화차 판매</p>
                                   {chipAmt === 0 && !tea.recorded ? (
                                     <p className="text-xs text-gray-500">판매 없음</p>
                                   ) : (
                                     <>
                                       {chip && <>
                                       <div className="flex justify-between text-xs text-gray-800 mb-0.5"><span>면세</span><span className="font-medium">{fmtChipCount(chip.free)} · {chip.free.amount.toLocaleString()}원</span></div>
                                       <div className="flex justify-between text-xs text-blue-600 mb-0.5"><span>과세 (대추·표고버섯)</span><span className="font-medium">{fmtChipCount(chip.tax)} · {chip.tax.amount.toLocaleString()}원</span></div>
                                       <div className="flex justify-between text-xs text-gray-900 font-bold pt-1 mt-1 border-t border-orange-200"><span>칩 합계</span><span>{chip.amount.toLocaleString()}원</span></div>
                                       </>}
                                       {tea.recorded && <div className="flex justify-between text-xs text-amber-800 font-bold pt-1 mt-1 border-t border-orange-200"><span>쌍화차</span><span className="font-medium">{tea.count}개 · {tea.amount.toLocaleString()}원</span></div>}
                                       <div className="flex justify-between text-xs text-orange-800 font-bold mt-0.5"><span>뻥튀기 순매출 (합계 − 칩{tea.count > 0 ? ' − 쌍화차' : ''})</span><span>{(total - chipAmt - tea.amount).toLocaleString()}원</span></div>
                                     </>
                                   )}
                                 </div>
                               );
                             })()}

                             <div className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                                <p className="text-[9px] text-gray-400 mb-1 font-semibold">포스기 마감 정보</p>
                                <div className="flex justify-between text-xs text-gray-800"><span>종료 전 마지막 매출</span><span className="font-medium">{Number(r.sales?.finalPos || 0).toLocaleString()}원</span></div>
                             </div>

                             <div className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                                <p className="text-[9px] text-gray-400 mb-1 font-semibold">익일 자재 상태</p>
                                <div className="flex justify-between text-xs text-gray-800 mb-0.5"><span>포장 비닐</span><span className={r.inventory?.bagStatus === '부족' ? 'text-gray-900 font-bold' : 'text-gray-500'}>{r.inventory?.bagStatus || '미기입'}</span></div>
                                <div className="flex justify-between text-xs text-gray-800"><span>빵끈</span><span className={r.inventory?.tieStatus === '부족' ? 'text-gray-900 font-bold' : 'text-gray-500'}>{r.inventory?.tieStatus || '미기입'}</span></div>
                             </div>

                             <div className="bg-white border border-gray-200 p-4 rounded-xl text-gray-700 text-sm">
                               <p className="text-[9px] text-gray-400 mb-1 font-semibold">개선이 필요한 부분</p>
                               "{r.notes || '없음'}"
                             </div>
                             
                             <div className="grid grid-cols-5 gap-1.5">
                               {r.photos && Object.entries(r.photos).map(([key, url]) => (
                                 url && (
                                   <div key={key} onClick={()=>setSelectedPhoto({url, name: photoNames[key], date: r.date, worker: r.worker})} className="aspect-square bg-gray-50 rounded-lg overflow-hidden border border-gray-200 cursor-pointer">
                                      <img src={url} className="w-full h-full object-cover" />
                                   </div>
                                 )
                               ))}
                             </div>
                             <div className="flex gap-2 pt-2">
                                <button onClick={()=>startEdit(r)} className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 hover:bg-gray-50"><Edit2 size={14}/> 수정</button>
                                <button onClick={()=>setDeleteConfirmId({ id: r.id, col: 'reports' })} className="flex-1 py-3 bg-white border border-gray-200 text-gray-500 hover:text-gray-900 rounded-xl text-xs font-semibold flex items-center justify-center gap-1"><Trash2 size={14}/> 삭제</button>
                             </div>
                           </div>
                         )}
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>}
              </div>
            )}
          </div>

          {/* 스케쥴 배정 모달 */}
          {view === 'admin' && scheduleSelection && (
            <div className="fixed inset-0 bg-black/50 z-[300] flex items-center justify-center p-6 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-white p-8 rounded-3xl w-full max-w-sm border border-gray-200 shadow-xl animate-in zoom-in-95">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">{scheduleSelection.location}</p>
                    <h3 className="text-xl font-bold text-gray-900">{scheduleSelection.date}</h3>
                  </div>
                  <button onClick={()=>setScheduleSelection(null)} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"><X size={20}/></button>
                </div>
                
                <div className="mb-6 space-y-2">
                  <label className="text-[11px] text-gray-500 font-semibold pl-1">해당일 근무 임금</label>
                  <input
                    type="text"
                    value={formatComma(scheduleWage)}
                    onChange={e => setScheduleWage(parseComma(e.target.value))}
                    className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-right text-gray-900 focus:ring-2 ring-gray-200"
                    placeholder="0 원"
                  />
                  <div className="flex gap-1.5 mt-2">
                    <button onClick={() => setScheduleWage('120000')} className="flex-1 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-xs font-semibold text-gray-600">12만원</button>
                    <button onClick={() => setScheduleWage('130000')} className="flex-1 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-xs font-semibold text-gray-600">13만원</button>
                    <button onClick={() => setScheduleWage('140000')} className="flex-1 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-xs font-semibold text-gray-600">14만원</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-6">
                  {allManagers.map(m => (
                    <button key={m} onClick={() => assignWorkerToSchedule(m)} className={`py-3 rounded-xl border font-semibold text-xs transition-colors hover:opacity-80 ${getManagerColor(m)}`}>
                      {m} 배정
                    </button>
                  ))}
                </div>

                <button onClick={() => assignWorkerToSchedule('CLEAR')} className="w-full py-4 bg-white text-gray-500 hover:text-gray-900 rounded-xl font-semibold border border-gray-200 flex items-center justify-center gap-1.5 transition-colors">
                  <Trash2 size={16}/> 배정 삭제
                </button>
              </div>
            </div>
          )}

          {/* 비용 상세 모달 (자동 환산 + 계좌 드롭다운 기능 추가) */}
          {view === 'admin' && costSelectionDate && (
            <div className="fixed inset-0 bg-black/50 z-[300] flex items-center justify-center p-6 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-white p-6 rounded-3xl w-full max-w-sm border border-gray-200 shadow-xl animate-in zoom-in-95 flex flex-col max-h-[85vh]">
                <div className="flex justify-between items-center mb-5">
                  <div>
                    <p className="text-[10px] text-gray-500 font-semibold">비용 상세 내역</p>
                    <h3 className="text-xl font-bold text-gray-900">{costSelectionDate}</h3>
                  </div>
                  <button onClick={()=>setCostSelectionDate(null)} className="p-2 bg-gray-100 rounded-lg"><X size={20}/></button>
                </div>

                <div className="overflow-y-auto pr-1 space-y-5">
                   <div className="space-y-2">
                     <h4 className="text-[10px] text-gray-400 font-semibold pl-1">자동 계산 내역</h4>
                     {/* 자동 인건비 표시 */}
                     <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 flex justify-between items-center">
                        <span className="text-[11px] font-semibold text-blue-800 flex items-center gap-1.5"><CalendarDays size={14}/> 인건비 (자동 산출)</span>
                        <span className="text-base font-bold text-blue-900">{formatComma(actualLabor.daily[costSelectionDate] || 0)}원</span>
                     </div>
                     {/* 자동 재료비(쌀, 비닐, 빵끈) 표시 */}
                     {monthlyCosts.dailyMaterialCosts[costSelectionDate] > 0 && (
                        <div className="bg-green-50 p-4 rounded-xl border border-green-200 flex justify-between items-center">
                           <span className="text-[11px] font-semibold text-green-800 flex items-center gap-1.5"><Box size={14}/> 재료비 (자동 산출)</span>
                           <span className="text-base font-bold text-green-900">{formatComma(monthlyCosts.dailyMaterialCosts[costSelectionDate])}원</span>
                        </div>
                     )}
                   </div>

                   <div className="space-y-2">
                      <h4 className="text-[10px] text-gray-400 font-semibold pl-1">수동 추가 내역</h4>
                      {(monthlyCosts.manualByDate[costSelectionDate] || []).length === 0 ? (
                        <p className="text-[11px] text-gray-400 bg-white p-3 rounded-xl text-center border border-dashed border-gray-200">수동 비용이 없습니다.</p>
                      ) : (
                        (monthlyCosts.manualByDate[costSelectionDate] || []).map(c => (
                           <div key={c.id} className="bg-white p-3 rounded-xl border border-gray-200 flex justify-between items-center">
                              <div>
                                <span className="text-[9px] bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 mr-1.5 border border-gray-200">{c.category}</span>
                                <span className="text-[9px] bg-gray-50 text-gray-600 px-1.5 py-0.5 rounded mr-1.5 border border-gray-200">{c.account || '기업은행'}</span>
                                <span className="text-xs font-semibold text-gray-800">{c.description}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-gray-900">{formatComma(c.amount)}</span>
                                <button onClick={()=>setDeleteConfirmId({id: c.id, col: 'costs'})} className="text-gray-400 hover:text-gray-900"><Trash2 size={14}/></button>
                              </div>
                           </div>
                        ))
                      )}
                   </div>

                   <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-2.5">
                      <h4 className="text-[11px] text-gray-700 font-bold mb-1 flex items-center gap-1.5"><Plus size={12}/> 항목 추가</h4>
                      
                      <div className="flex gap-2">
                         <select value={costForm.category} onChange={e=>setCostForm({...costForm, category: e.target.value})} className="w-2/5 p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-800 outline-none">
                            {COST_CATEGORIES.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                         </select>
                         <input type="text" value={formatComma(costForm.amount)} onChange={e=>setCostForm({...costForm, amount: parseComma(e.target.value)})} placeholder="금액" className="w-3/5 p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-sm font-bold text-right text-gray-900 outline-none" />
                      </div>
                      <div className="flex gap-2">
                        <select value={costForm.account} onChange={e=>setCostForm({...costForm, account: e.target.value})} className="w-2/5 p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-800 outline-none">
                           {ACCOUNT_OPTIONS.map(acc => (
                             <option key={acc} value={acc}>{acc}</option>
                           ))}
                        </select>
                        <input type="text" value={costForm.description} onChange={e=>setCostForm({...costForm, description: e.target.value})} placeholder="내용 설명" className="w-3/5 p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-800 outline-none" />
                      </div>
                      <button onClick={handleAddCost} className="w-full py-3 bg-gray-900 text-white rounded-lg text-xs font-bold mt-1 active:scale-95 transition-transform">추가하기</button>
                   </div>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (view === 'attendance') {
      const canSubmit = attendanceForm.worker && attendanceForm.location && attendanceForm.photo && attendanceForm.contractSig && !attendanceSubmitting;
      return (
        <div className="max-w-md mx-auto bg-gray-50 min-h-screen pb-32 font-sans">
          <header className="bg-white p-5 border-b border-gray-200 flex justify-between items-center sticky top-0 z-20">
            <button onClick={() => setView('home')} className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"><ChevronLeft size={14} className="text-gray-700"/><span className="text-xs font-semibold text-gray-700">첫 페이지로</span></button>
            <h1 className="font-bold text-gray-900 text-lg">출근 보고</h1>
            <div className="w-8 h-8"/>
          </header>
          <div className="p-4 space-y-4">
            {attendanceSuccess ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 size={40} className="text-green-600"/>
                </div>
                <p className="text-xl font-bold text-gray-900">출근 보고 완료!</p>
                <p className="text-sm text-gray-500">오늘도 좋은 하루 되세요 😊</p>
                <button onClick={() => { setAttendanceForm({ worker: '', location: '', photo: null, workStart: defaultWorkStart(getTodayString()), workEnd: '18:00', date: getTodayString(), contractSig: '' }); setAttendanceContractSaved(false); setContractSigUrl(''); setAttendanceSuccess(false); setView('home'); }} className="mt-2 px-6 py-3 bg-gray-900 text-white rounded-xl font-bold text-sm">첫페이지로 이동</button>
              </div>
            ) : (
              <>
                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-gray-500 font-semibold mb-0.5">근무 날짜</p>
                      <p className="text-base font-black text-gray-900">{attendanceForm.date}</p>
                    </div>
                    <button
                      onClick={() => { setShowDatePwd(true); setDatePwdInput(''); setDatePwdVerified(false); setDatePwdError(false); }}
                      className="px-3 py-1.5 bg-gray-100 rounded-lg text-xs font-bold text-gray-600 border border-gray-200 active:scale-95 transition-all">
                      날짜 변경
                    </button>
                  </div>
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">1. 매니저 선택</h2>
                  <div className="grid grid-cols-3 gap-2">
                    {allManagers.map(m => (
                      <button key={m} onClick={() => setAttendanceForm(p => ({ ...p, worker: m }))}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border-2 transition-all ${attendanceForm.worker === m ? 'border-gray-900 bg-gray-50' : 'border-transparent bg-gray-100'}`}>
                        <div className="w-12 h-12 rounded-full overflow-hidden">
                          {managerAvatars[m] ? <div className="w-full h-full">{managerAvatars[m]}</div>
                            : <div className="w-full h-full rounded-full bg-gray-200 flex items-center justify-center text-lg font-bold text-gray-500">{m[0]}</div>}
                        </div>
                        <span className={`text-xs font-semibold ${attendanceForm.worker === m ? 'text-gray-900' : 'text-gray-500'}`}>{m}</span>
                      </button>
                    ))}
                  </div>
                </section>


                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">2. 위치 선택</h2>
                  <div className="grid grid-cols-2 gap-3">
                    {['상행선', '하행선'].map(loc => (
                      <button key={loc} onClick={() => setAttendanceForm(p => ({ ...p, location: loc }))}
                        className={`py-4 rounded-xl font-bold text-sm border-2 transition-all ${attendanceForm.location === loc ? 'bg-gray-900 text-white border-gray-900' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                        {loc}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">3. 근무 시간 입력</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-gray-500 font-semibold pl-1">출근 시각</label>
                      <select value={attendanceForm.workStart} onChange={e=>setAttendanceForm(f=>({...f,workStart:e.target.value}))}
                        className="w-full p-3 bg-gray-50 rounded-xl border-2 border-gray-200 outline-none font-bold text-gray-900 text-sm focus:border-gray-500">
                        <option value="">선택</option>
                        {TIME_OPTIONS_30.map(t=><option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-gray-500 font-semibold pl-1">퇴근 시각 (예정)</label>
                      <select value={attendanceForm.workEnd} onChange={e=>setAttendanceForm(f=>({...f,workEnd:e.target.value}))}
                        className="w-full p-3 bg-gray-50 rounded-xl border-2 border-gray-200 outline-none font-bold text-gray-900 text-sm focus:border-gray-500">
                        <option value="">선택</option>
                        {TIME_OPTIONS_30.map(t=><option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">4. 출근 사진 촬영</h2>
                  <label className={`relative flex flex-col items-center justify-center w-full aspect-[4/3] rounded-xl border-2 border-dashed cursor-pointer overflow-hidden transition-all ${attendanceForm.photo ? 'border-gray-400 bg-gray-50' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'}`}>
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleAttendancePhoto} disabled={isUploading}/>
                    {isUploading ? (
                      <Loader2 size={32} className="animate-spin text-gray-400"/>
                    ) : attendanceForm.photo ? (
                      <>
                        <img src={attendanceForm.photo} className="w-full h-full object-cover"/>
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                          <div className="bg-white/90 rounded-full px-3 py-1 text-xs font-bold text-gray-800 flex items-center gap-1"><Camera size={12}/> 다시 촬영</div>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-gray-400">
                        <Camera size={40}/>
                        <span className="text-sm font-semibold">카메라로 촬영하기</span>
                        <span className="text-xs">앨범 선택 불가 · 카메라 직접 촬영만 허용</span>
                      </div>
                    )}
                  </label>
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">5. 단기근로계약서 서명</h2>
                  {attendanceForm.contractSig ? (
                    <div className="flex items-center gap-3 p-3 bg-green-50 rounded-xl border border-green-200">
                      <CheckCircle2 size={20} className="text-green-600 shrink-0"/>
                      <div>
                        <p className="text-sm font-bold text-green-700">서명 완료</p>
                        <p className="text-xs text-green-600 mt-0.5">계약서에 서명하였습니다</p>
                      </div>
                      <button onClick={() => { setAttendanceContractSaved(false); setContractSigUrl(''); setAttendanceForm(f => ({ ...f, contractSig: '' })); setShowAttendanceContract(true); }} className="ml-auto text-xs text-green-600 underline shrink-0">다시 서명</button>
                    </div>
                  ) : (
                    <button onClick={() => { setAttendanceContractSaved(false); setContractSigUrl(''); setShowAttendanceContract(true); }}
                      disabled={!attendanceForm.worker || !attendanceForm.location}
                      className={`w-full py-3 rounded-xl font-bold text-sm border-2 transition-all ${attendanceForm.worker && attendanceForm.location ? 'border-gray-900 bg-gray-900 text-white active:scale-95' : 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'}`}>
                      계약서 확인 및 서명하기
                    </button>
                  )}
                </section>

                <button onClick={submitAttendance} disabled={!canSubmit}
                  className={`w-full py-4 rounded-xl font-bold text-base transition-all ${canSubmit ? 'bg-gray-900 text-white active:scale-95' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}>
                  {attendanceSubmitting ? <span className="flex items-center justify-center gap-2"><Loader2 size={18} className="animate-spin"/> 제출 중...</span> : '출근 보고 제출하기'}
                </button>
              </>
            )}
          </div>
        </div>
      );
    }

    if (view === 'notices') {
      return (
        <div className="max-w-md mx-auto bg-gray-50 min-h-screen pb-40 font-sans">
          <header className="bg-white p-5 border-b border-gray-200 flex justify-between items-center sticky top-0 z-20">
            <button onClick={() => setView('home')} className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"><ChevronLeft size={14} className="text-gray-700"/><span className="text-xs font-semibold text-gray-700">첫 페이지로</span></button>
            <h1 className="font-bold text-gray-900 text-lg">운영 참고사항</h1>
            <button onClick={() => { setShowNoticeForm(v => !v); setNoticeTitle(''); setNoticeContent(''); }} className="w-8 h-8 rounded-lg flex items-center justify-center bg-gray-900 text-white">
              {showNoticeForm ? <X size={16}/> : <Plus size={16}/>}
            </button>
          </header>
          <div className="p-4 space-y-4">
            {showNoticeForm && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                <input
                  type="text"
                  value={noticeTitle}
                  onChange={e => setNoticeTitle(e.target.value)}
                  placeholder="제목"
                  autoFocus
                  className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-sm font-semibold text-gray-900 focus:ring-1 ring-gray-400"
                />
                <textarea
                  value={noticeContent}
                  onChange={e => setNoticeContent(e.target.value)}
                  placeholder="내용을 입력하세요&#10;&#10;예) 보건증에 구분: 직원 or 단기 아르바이트 반드시 기재&#10;이름:&#10;입사일:&#10;전화번호:&#10;코너명: 뻥튀기"
                  rows={8}
                  className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-sm text-gray-800 focus:ring-1 ring-gray-400 resize-none"
                />
                <button
                  onClick={async () => { await saveNotice(); setShowNoticeForm(false); }}
                  disabled={!noticeTitle.trim()}
                  className="w-full py-3 bg-gray-900 text-white rounded-xl text-sm font-bold disabled:opacity-40 active:scale-95 transition-all"
                >등록하기</button>
              </div>
            )}

            {notices.length === 0 ? (
              <div className="text-center py-16 text-gray-400 text-sm font-medium">등록된 참고사항이 없습니다.</div>
            ) : (
              notices.map(n => (
                <div key={n.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                  {editNoticeId === n.id ? (
                    <div className="p-5 space-y-3">
                      <input
                        type="text"
                        value={editNoticeData.title}
                        onChange={e => setEditNoticeData({...editNoticeData, title: e.target.value})}
                        className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-sm font-semibold"
                      />
                      <textarea
                        value={editNoticeData.content}
                        onChange={e => setEditNoticeData({...editNoticeData, content: e.target.value})}
                        rows={8}
                        className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-sm resize-none"
                      />
                      <div className="flex gap-2">
                        <button onClick={saveNoticeEdit} className="flex-1 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-bold">저장</button>
                        <button onClick={() => setEditNoticeId(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-bold">취소</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        onClick={() => setExpandedNoticeId(expandedNoticeId === n.id ? null : n.id)}
                        className="w-full flex justify-between items-center p-5 text-left"
                      >
                        <span className="text-sm font-bold text-gray-900">{n.title}</span>
                        {expandedNoticeId === n.id ? <ChevronUp size={16} className="text-gray-400 shrink-0"/> : <ChevronDown size={16} className="text-gray-400 shrink-0"/>}
                      </button>
                      {expandedNoticeId === n.id && (
                        <div className="px-5 pb-5 space-y-4 border-t border-gray-100 pt-4 animate-in fade-in">
                          <pre className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap font-sans">{n.content || '내용 없음'}</pre>
                          <div className="flex gap-2 pt-2">
                            <button onClick={() => { setEditNoticeId(n.id); setEditNoticeData({ title: n.title, content: n.content || '' }); }} className="flex-1 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1"><Edit2 size={13}/> 수정</button>
                            <button onClick={() => setDeleteConfirmId({ id: n.id, col: 'notices' })} className="flex-1 py-2.5 bg-white border border-gray-200 text-gray-500 hover:text-red-600 rounded-xl text-xs font-semibold flex items-center justify-center gap-1"><Trash2 size={13}/> 삭제</button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (view === 'reference') {
      const currentRefs = references.filter(r => r.direction === refDirectionTab);
      return (
         <div className="max-w-md mx-auto bg-gray-50 min-h-screen pb-40 font-sans">
            <header className="bg-white p-5 border-b border-gray-200 flex justify-between items-center sticky top-0 z-20">
               <button onClick={() => setView('home')} className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"><ChevronLeft size={14} className="text-gray-700"/><span className="text-xs font-semibold text-gray-700">첫 페이지로</span></button>
               <h1 className="font-bold text-gray-900 text-lg">사진 레퍼런스</h1>
               <div className="w-8"></div>
            </header>
            <div className="p-4 space-y-5">
               <div className="flex gap-2 p-1.5 bg-gray-200 rounded-xl">
                  <button onClick={()=>setRefDirectionTab('상행선')} className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${refDirectionTab === '상행선' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>상행선 레퍼런스</button>
                  <button onClick={()=>setRefDirectionTab('하행선')} className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${refDirectionTab === '하행선' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>하행선 레퍼런스</button>
               </div>
               
               <div className="flex justify-end mb-2">
                  <label className="bg-gray-900 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer active:scale-95 transition-transform shadow-sm">
                     {isUploading ? <Loader2 className="animate-spin" size={16}/> : <Upload size={16}/>}
                     {isUploading ? '업로드 중...' : '새 사진 첨부'}
                     <input type="file" accept="image/*" className="hidden" onChange={handleRefUpload} disabled={isUploading}/>
                  </label>
               </div>
               
               <div className="grid grid-cols-2 gap-3">
                  {currentRefs.length === 0 && (
                     <div className="col-span-2 text-center py-12 text-gray-400 font-semibold text-sm bg-white rounded-2xl border border-dashed border-gray-200">등록된 사진이 없습니다.</div>
                  )}
                  {currentRefs.map(ref => (
                     <div key={ref.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-200 flex flex-col animate-in slide-in-from-bottom-2">
                        <div className="aspect-square bg-gray-100 relative cursor-pointer group" onClick={() => setSelectedPhoto({url: ref.imageUrl, name: '레퍼런스', date: new Date(ref.timestamp).toLocaleDateString(), worker: ''})}>
                           <img src={ref.imageUrl} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                           <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Maximize2 className="text-white" size={24}/>
                           </div>
                        </div>
                        <div className="p-3 bg-white flex flex-col flex-1">
                           {editRefId === ref.id ? (
                              <div className="space-y-2 flex-1 flex flex-col">
                                 <input autoFocus type="text" value={editRefDesc} onChange={e=>setEditRefDesc(e.target.value)} className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-800 outline-none" placeholder="설명 입력..."/>
                                 <div className="flex gap-1.5 mt-auto">
                                    <button onClick={saveReferenceEdit} className="flex-1 bg-gray-900 text-white py-1.5 rounded-md text-[10px] font-bold">저장</button>
                                    <button onClick={()=>setEditRefId(null)} className="flex-1 bg-gray-200 text-gray-700 py-1.5 rounded-md text-[10px] font-bold">취소</button>
                                 </div>
                              </div>
                           ) : (
                              <div className="flex-1 flex flex-col">
                                 <p className="text-xs font-semibold text-gray-800 line-clamp-2 min-h-[2rem] leading-relaxed break-words">{ref.description || <span className="text-gray-400 italic font-normal">설명 없음</span>}</p>
                                 <div className="flex justify-end gap-1.5 mt-2 pt-2 border-t border-gray-100">
                                    <button onClick={() => { setEditRefId(ref.id); setEditRefDesc(ref.description || ''); }} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Edit2 size={14}/></button>
                                    <button onClick={() => setDeleteConfirmId({id: ref.id, col: 'references'})} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14}/></button>
                                 </div>
                              </div>
                           )}
                        </div>
                     </div>
                  ))}
               </div>
            </div>
         </div>
      );
    }

    if (view === 'contract') {
      const dailyWc = dailyContractForm.workStart && dailyContractForm.workEnd
        ? calcWorkFromTimes(dailyContractForm.workStart, dailyContractForm.workEnd, (dbManagers.find(m=>m.name===dailyContractForm.worker)?.hourlyRate)||HOURLY_RATE)
        : null;
      const dailyRate = (dbManagers.find(m=>m.name===dailyContractForm.worker)?.hourlyRate) || HOURLY_RATE;
      const dailyPension = (dailyWc && !dailyContractForm.isTemp) ? Math.round(dailyWc.dailyPay * PENSION_RATE) : 0;
      const dailyHealth  = (dailyWc && !dailyContractForm.isTemp) ? Math.round(dailyWc.dailyPay * HEALTH_RATE)  : 0;
      return (
        <div className="max-w-md mx-auto bg-gray-50 min-h-screen pb-20 font-sans">
          <header className="bg-white p-4 border-b border-gray-200 sticky top-0 z-20 flex items-center gap-3 shadow-sm">
            <button onClick={() => { if(contractViewType==='selection') setView('home'); else setContractViewType('selection'); }} className="p-2 rounded-lg bg-gray-100">
              <ChevronLeft size={16} className="text-gray-700"/>
            </button>
            <h1 className="font-bold text-gray-900 text-base flex-1">근로계약서</h1>
          </header>

          <div className="p-4 space-y-4">
            {/* 유형 선택 */}
            {contractViewType === 'selection' && (
              <div className="space-y-4 pt-4">
                <p className="text-sm text-gray-500 text-center">계약서 유형을 선택해주세요</p>
                <button onClick={() => setContractViewType('term')}
                  className="w-full bg-white border-2 border-orange-300 rounded-2xl p-5 text-left shadow-sm active:scale-95 transition-all">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">📋</span>
                    <span className="font-bold text-gray-900 text-base">단시간 근로계약서</span>
                  </div>
                  <p className="text-xs text-gray-500 ml-9">1년 기간제 · 주 3일(금·토·일) 반복 근무용<br/>계약 시작일로부터 1년 자동 설정</p>
                </button>
                <button onClick={() => setContractViewType('daily')}
                  className="w-full bg-white border-2 border-blue-300 rounded-2xl p-5 text-left shadow-sm active:scale-95 transition-all">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">📄</span>
                    <span className="font-bold text-gray-900 text-base">1일 단기 근로계약서</span>
                  </div>
                  <p className="text-xs text-gray-500 ml-9">하루만 근무하는 단기·급구 알바용<br/>당일 근무 시간과 조건을 기재합니다</p>
                </button>
              </div>
            )}

            {/* 단기간 근로계약서 */}
            {contractViewType === 'term' && !termContractSaved && (
              <div className="space-y-4">
                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-orange-400 pl-2">1. 근로자 선택</h2>
                  <div className="grid grid-cols-3 gap-2">
                    {allManagers.map(m => (
                      <button key={m} onClick={() => setTermContractForm(f=>({...f, worker:m}))}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border-2 transition-all ${termContractForm.worker===m ? 'border-orange-400 bg-orange-50' : 'border-transparent bg-gray-100'}`}>
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-base font-bold text-gray-500">{m[0]}</div>
                        <span className={`text-xs font-semibold ${termContractForm.worker===m ? 'text-orange-700' : 'text-gray-500'}`}>{m}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-orange-400 pl-2">2. 계약 기간</h2>
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">계약 시작일</label>
                    <input type="date" value={termContractForm.contractStart}
                      onChange={e => setTermContractForm(f=>({...f, contractStart:e.target.value}))}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-orange-400"/>
                  </div>
                  {termContractForm.contractStart && (
                    <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 flex justify-between items-center">
                      <span className="text-xs text-gray-500">계약 종료일 (자동, 1년)</span>
                      <span className="text-sm font-bold text-orange-700">{fmtKorDate(oneYearLater(termContractForm.contractStart))}</span>
                    </div>
                  )}
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-orange-400 pl-2">3. 시급 설정</h2>
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">포괄 시급 (원)</label>
                    <div className="relative">
                      <input type="number" value={termContractForm.hourlyRate}
                        onChange={e => setTermContractForm(f=>({...f, hourlyRate: e.target.value}))}
                        placeholder="예: 14000"
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-orange-400 pr-16"/>
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-400">원/시간</span>
                    </div>
                  </div>
                  {Number(termContractForm.hourlyRate) > 0 && (() => {
                    const rate = Number(termContractForm.hourlyRate);
                    const friPay = rate * 8;
                    const satSunPay = rate * 9;
                    const weeklyPay = rate * 26;
                    const ins = Math.round(weeklyPay * INS_RATE);
                    const net = weeklyPay - ins;
                    return (
                      <div className="bg-orange-50 rounded-xl p-4 space-y-1.5 text-xs">
                        <div className="flex justify-between"><span className="text-gray-500">금요일 일급 (8h)</span><span className="font-bold">{friPay.toLocaleString()}원</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">토·일 일급 (9h)</span><span className="font-bold">{satSunPay.toLocaleString()}원</span></div>
                        <div className="flex justify-between font-bold border-t border-orange-200 pt-1.5"><span>주급 합계</span><span>{weeklyPay.toLocaleString()}원</span></div>
                        <div className="flex justify-between text-red-500"><span>보험료 공제 ({(INS_RATE*100).toFixed(2)}%)</span><span>-{ins.toLocaleString()}원</span></div>
                        <div className="flex justify-between font-black text-sm text-orange-600 border-t border-orange-200 pt-1.5"><span>실지급액</span><span>{net.toLocaleString()}원</span></div>
                      </div>
                    );
                  })()}
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-orange-400 pl-2">4. 계약서 내용 확인 및 서명</h2>
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs text-gray-600 max-h-48 overflow-y-auto space-y-1 leading-relaxed">
                    <p className="font-bold text-gray-800 text-center mb-2">단시간근로자 근로계약서</p>
                    <p>계약기간: {termContractForm.contractStart||'____'} ~ {termContractForm.contractStart ? oneYearLater(termContractForm.contractStart) : '____'}</p>
                    <p>근무장소: 경기도 용인시 처인구 처인휴게소 1층</p>
                    <p>근로일: 주 3일 (금·토·일) / 주 26유급시간</p>
                    <p>포괄시급: {termContractForm.hourlyRate ? `${Number(termContractForm.hourlyRate).toLocaleString()}원` : '____원'} / 주급: {termContractForm.hourlyRate ? `${(Number(termContractForm.hourlyRate)*26).toLocaleString()}원` : '____원'}</p>
                    <p>임금지급: 매주 월요일(전주 금·토·일 근무분)</p>
                    <p className="mt-2 text-[10px] text-gray-400">※ 특약: 휴게소 팝업 철수 시 별도 해고 예고 없이 계약 자동 종료</p>
                  </div>
                  <p className="text-xs text-gray-500 text-center">아래 박스에 서명해주세요</p>
                  <div className="border-2 border-dashed border-gray-300 rounded-xl overflow-hidden bg-white">
                    <canvas ref={signatureCanvasRef} width={340} height={120} className="w-full touch-none block"
                      onPointerDown={e=>{const c=signatureCanvasRef.current;if(!c)return;e.currentTarget.setPointerCapture(e.pointerId);const r=c.getBoundingClientRect();const ctx=c.getContext('2d');ctx.beginPath();ctx.moveTo((e.clientX-r.left)*(c.width/r.width),(e.clientY-r.top)*(c.height/r.height));c._drawing=true;}}
                      onPointerMove={e=>{const c=signatureCanvasRef.current;if(!c||!c._drawing)return;const r=c.getBoundingClientRect();const ctx=c.getContext('2d');ctx.lineWidth=2;ctx.strokeStyle='#111';ctx.lineTo((e.clientX-r.left)*(c.width/r.width),(e.clientY-r.top)*(c.height/r.height));ctx.stroke();}}
                      onPointerUp={e=>{const c=signatureCanvasRef.current;if(!c)return;c._drawing=false;setTermContractSig(c.toDataURL());}}/>
                  </div>
                  {termContractSig && <button onClick={()=>{const c=signatureCanvasRef.current;if(c){c.getContext('2d').clearRect(0,0,c.width,c.height);}setTermContractSig('');}} className="text-xs text-gray-400 underline w-full text-center">서명 지우기</button>}
                </section>

                <button onClick={submitTermContract}
                  disabled={!termContractForm.worker || !termContractForm.contractStart || !termContractForm.hourlyRate || !termContractSig || termContractSubmitting}
                  className="w-full py-4 rounded-2xl font-bold text-white text-base transition-all disabled:opacity-40 bg-orange-500 active:scale-95 shadow-md">
                  {termContractSubmitting ? '저장 중...' : '단시간 근로계약서 제출'}
                </button>
              </div>
            )}

            {contractViewType === 'term' && termContractSaved && (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center">
                  <CheckCircle2 size={40} className="text-orange-500"/>
                </div>
                <p className="text-xl font-bold text-gray-900">계약서 제출 완료!</p>
                <p className="text-sm text-gray-500">{termContractForm.worker}님 단시간 근로계약서가 접수되었습니다.</p>
                <button onClick={() => {
                  const w = window.open('', '_blank');
                  if (w) {
                    const saved = {...termContractForm, contractEnd: oneYearLater(termContractForm.contractStart)};
                    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>단시간근로계약서</title><style>${CONTRACT_STYLE}</style></head><body>${buildTermContractBody(saved, termContractSig, CEO_SIGNATURE_URL)}<script>window.onload=function(){window.print();}<\/script></body></html>`);
                    w.document.close(); w.focus();
                  }
                }} className="px-5 py-3 bg-orange-100 text-orange-700 rounded-xl font-bold text-sm border border-orange-200">
                  📄 계약서 PDF 저장
                </button>
                <button onClick={() => { setContractViewType('selection'); setTermContractSaved(false); setTermContractSig(''); setView('home'); }}
                  className="mt-2 px-6 py-3 bg-gray-900 text-white rounded-xl font-bold text-sm">첫페이지로 이동</button>
              </div>
            )}

            {/* 1일 단기 근로계약서 */}
            {contractViewType === 'daily' && !dailyContractSaved && (
              <div className="space-y-4">
                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-blue-400 pl-2">1. 근로자 선택</h2>
                  <div className="grid grid-cols-3 gap-2">
                    {allManagers.map(m => (
                      <button key={m} onClick={() => setDailyContractForm(f=>({...f, worker:m}))}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border-2 transition-all ${dailyContractForm.worker===m ? 'border-blue-400 bg-blue-50' : 'border-transparent bg-gray-100'}`}>
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-base font-bold text-gray-500">{m[0]}</div>
                        <span className={`text-xs font-semibold ${dailyContractForm.worker===m ? 'text-blue-700' : 'text-gray-500'}`}>{m}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-blue-400 pl-2">2. 근로자 유형</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => setDailyContractForm(f=>({...f, isTemp:false}))}
                      className={`py-3 rounded-xl font-bold text-sm border-2 transition-all flex flex-col items-center gap-1 ${!dailyContractForm.isTemp ? 'bg-gray-900 text-white border-gray-900' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                      <span>👤</span><span>일반 근로자</span>
                      <span className="text-[10px] font-normal opacity-70">보험료 공제 적용</span>
                    </button>
                    <button onClick={() => setDailyContractForm(f=>({...f, isTemp:true}))}
                      className={`py-3 rounded-xl font-bold text-sm border-2 transition-all flex flex-col items-center gap-1 ${dailyContractForm.isTemp ? 'bg-purple-600 text-white border-purple-600' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                      <span>⚡</span><span>단기 급구</span>
                      <span className="text-[10px] font-normal opacity-70">보험료 없음</span>
                    </button>
                  </div>
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-blue-400 pl-2">3. 근무 정보</h2>
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">근무일</label>
                    <input type="date" value={dailyContractForm.date}
                      onChange={e => setDailyContractForm(f=>({...f, date:e.target.value}))}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-blue-400"/>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">위치</label>
                    <div className="grid grid-cols-2 gap-2">
                      {['상행선','하행선'].map(loc => (
                        <button key={loc} onClick={() => setDailyContractForm(f=>({...f, location:loc}))}
                          className={`py-2.5 rounded-xl font-bold text-sm border-2 transition-all ${dailyContractForm.location===loc ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-gray-200 bg-gray-50 text-gray-600'}`}>
                          {loc}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">출근 시간</label>
                      <select value={dailyContractForm.workStart} onChange={e=>setDailyContractForm(f=>({...f, workStart:e.target.value}))}
                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-blue-400">
                        <option value="">선택</option>
                        {TIME_OPTIONS_30.map(t=><option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">퇴근 시간</label>
                      <select value={dailyContractForm.workEnd} onChange={e=>setDailyContractForm(f=>({...f, workEnd:e.target.value}))}
                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-blue-400">
                        <option value="">선택</option>
                        {TIME_OPTIONS_30.map(t=><option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                  {dailyWc && (
                    <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 text-xs text-blue-700 space-y-0.5">
                      <p>총 {fmtH(dailyWc.totalHours)}시간 · 휴게 {dailyWc.breakHours*60}분 · 유급 {fmtH(dailyWc.paidHours)}시간</p>
                      <p>일급 {dailyWc.dailyPay.toLocaleString()}원 {dailyPension>0?`/ 연금 ${dailyPension.toLocaleString()}원 / 건보 ${dailyHealth.toLocaleString()}원`:''}</p>
                      <p className="font-bold">실지급 {(dailyWc.dailyPay - dailyPension - dailyHealth).toLocaleString()}원</p>
                    </div>
                  )}
                </section>

                <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-800 border-l-4 border-blue-400 pl-2">4. 계약서 서명</h2>
                  <p className="text-xs text-gray-500 text-center">아래 박스에 서명해주세요</p>
                  <div className="border-2 border-dashed border-gray-300 rounded-xl overflow-hidden bg-white">
                    <canvas ref={signatureCanvasRef} width={340} height={120} className="w-full touch-none block"
                      onPointerDown={e=>{const c=signatureCanvasRef.current;if(!c)return;e.currentTarget.setPointerCapture(e.pointerId);const r=c.getBoundingClientRect();const ctx=c.getContext('2d');ctx.beginPath();ctx.moveTo((e.clientX-r.left)*(c.width/r.width),(e.clientY-r.top)*(c.height/r.height));c._drawing=true;}}
                      onPointerMove={e=>{const c=signatureCanvasRef.current;if(!c||!c._drawing)return;const r=c.getBoundingClientRect();const ctx=c.getContext('2d');ctx.lineWidth=2;ctx.strokeStyle='#111';ctx.lineTo((e.clientX-r.left)*(c.width/r.width),(e.clientY-r.top)*(c.height/r.height));ctx.stroke();}}
                      onPointerUp={e=>{const c=signatureCanvasRef.current;if(!c)return;c._drawing=false;setDailyContractSig(c.toDataURL());}}/>
                  </div>
                  {dailyContractSig && <button onClick={()=>{const c=signatureCanvasRef.current;if(c){c.getContext('2d').clearRect(0,0,c.width,c.height);}setDailyContractSig('');}} className="text-xs text-gray-400 underline w-full text-center">서명 지우기</button>}
                </section>

                <button onClick={submitDailyContract}
                  disabled={!dailyContractForm.worker || !dailyContractForm.location || !dailyContractForm.workStart || !dailyContractForm.workEnd || !dailyContractSig || dailyContractSubmitting}
                  className="w-full py-4 rounded-2xl font-bold text-white text-base transition-all disabled:opacity-40 bg-blue-500 active:scale-95 shadow-md">
                  {dailyContractSubmitting ? '저장 중...' : '1일 단기 근로계약서 제출'}
                </button>
              </div>
            )}

            {contractViewType === 'daily' && dailyContractSaved && (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center">
                  <CheckCircle2 size={40} className="text-blue-500"/>
                </div>
                <p className="text-xl font-bold text-gray-900">계약서 제출 완료!</p>
                <p className="text-sm text-gray-500">{dailyContractForm.worker}님 1일 단기 근로계약서가 접수되었습니다.</p>
                <button onClick={() => {
                  const mp = dbManagers.find(m=>m.name===dailyContractForm.worker);
                  const rrnForPrint = mp?.rrn || staticRrns[dailyContractForm.worker] || '';
                  printContract({worker:dailyContractForm.worker,date:dailyContractForm.date,location:dailyContractForm.location,workStart:dailyContractForm.workStart,workEnd:dailyContractForm.workEnd,phone:mp?.phone||'',rrn:rrnForPrint,hourlyRate:dailyRate,isTemp:dailyContractForm.isTemp}, dailyContractSig,'처인휴게소',CEO_SIGNATURE_URL);
                }} className="px-5 py-3 bg-blue-100 text-blue-700 rounded-xl font-bold text-sm border border-blue-200">
                  📄 계약서 PDF 저장
                </button>
                <button onClick={() => { setContractViewType('selection'); setDailyContractSaved(false); setDailyContractSig(''); setView('home'); }}
                  className="mt-2 px-6 py-3 bg-gray-900 text-white rounded-xl font-bold text-sm">첫페이지로 이동</button>
              </div>
            )}
          </div>
        </div>
      );
    }

    if (view === 'manual_open' || view === 'manual_close') {
      const isOpen = view === 'manual_open';
      const manualItems = isOpen ? openManualItems : closeManualItems;
      const checks = isOpen ? openChecks : closeChecks;
      const toggleFn = isOpen ? toggleOpenManualCheck : toggleCloseManualCheck;
      const checkedCount = Object.values(checks).filter(Boolean).length;
      const progress = Math.round((checkedCount / manualItems.length) * 100);

      return (
        <div className="max-w-md mx-auto bg-gray-50 min-h-screen pb-40 font-sans">
          <header className="bg-white p-5 border-b border-gray-200 flex justify-between items-center sticky top-0 z-20 shadow-sm">
            <button onClick={() => setView('home')} className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"><ChevronLeft size={14} className="text-gray-700"/><span className="text-xs font-semibold text-gray-700">첫 페이지로</span></button>
            <h1 className="font-bold text-gray-900 text-lg">하트뻥튀기 매뉴얼</h1>
            <div className="w-8"></div>
          </header>
          <div className="p-4 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5 animate-in slide-in-from-top-4">
              <div className="flex justify-between items-end">
                <h2 className="text-sm font-bold text-gray-900 border-l-4 border-gray-900 pl-2">
                  {isOpen ? '오픈 매뉴얼' : '마감 매뉴얼'}
                </h2>
                <span className="text-xl font-bold text-gray-800">{progress}%</span>
              </div>
              <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-gray-800 transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-xs text-gray-500 leading-relaxed text-center bg-gray-50 p-3 rounded-lg border border-gray-200">
                {isOpen ? '적혀있는 순서대로 꼼꼼히 오픈해주세요.' : '깨끗한 매장을 위해 마감 수칙을 꼭 지켜주세요. 수고하셨습니다.'}
              </p>
            </div>
            
            <div className="space-y-2.5">
              {manualItems.map((item) => (
                <button 
                  key={item.id}
                  onClick={() => toggleFn(item.id)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all duration-200 transform active:scale-[0.98] ${checks[item.id] ? 'bg-gray-50 border-gray-300' : 'bg-white border-gray-200 shadow-sm'}`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${checks[item.id] ? 'bg-gray-800 text-white' : 'bg-gray-100'}`}>
                    {checks[item.id] ? <CheckCircle2 size={20}/> : item.icon}
                  </div>
                  <span className={`flex-1 text-left font-medium text-sm leading-snug ${checks[item.id] ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                    {item.title}
                  </span>
                  {!checks[item.id] && <Circle size={24} className="text-gray-200 flex-shrink-0"/>}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-md mx-auto bg-gray-50 min-h-screen pb-20 font-sans">
        <header className="bg-white p-5 border-b border-gray-200 sticky top-0 z-20 flex justify-between items-center shadow-sm">
          <button onClick={() => setView('home')} className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"><ChevronLeft size={14} className="text-gray-700"/><span className="text-xs font-semibold text-gray-700">첫 페이지로</span></button>
          <h1 className="font-bold text-gray-900 text-lg flex items-center gap-1 tracking-tight">❤️ 하트뻥튀기</h1>
          <button onClick={() => { setAttendanceForm({ worker: '', location: '', photo: null, workStart: defaultWorkStart(getTodayString()), workEnd: '18:00', date: getTodayString() }); setAttendanceSuccess(false); setView('attendance'); }} className="flex items-center gap-1 bg-emerald-600 text-white text-[11px] font-bold px-3 py-2 rounded-xl shadow-sm active:scale-95 transition-all whitespace-nowrap">
            <UserPlus size={14}/> 출근 보고
          </button>
        </header>

        <div className="p-4 space-y-5 animate-in slide-in-from-bottom-4 duration-700">
          <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
             <div className="flex-1 flex flex-col">
                <span className="text-[10px] font-semibold text-gray-500 mb-0.5">보고 일자</span>
                <input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="text-sm font-bold text-gray-900 bg-transparent border-none p-0 focus:ring-0 cursor-pointer" />
             </div>
             <div className="flex gap-2">
                <div className="flex flex-col items-center">
                   <span className="text-[9px] text-gray-400 mb-1 font-semibold flex items-center gap-0.5">상행 <ArrowUp size={10} className="text-red-500" style={{ transform: 'rotate(20deg)' }}/></span>
                   <span className={`text-[9px] px-2 py-0.5 rounded border transition-all ${dailyStatus.상행선 === '제출완료' ? 'bg-red-600 text-white border-red-600' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>{dailyStatus.상행선}</span>
                </div>
                <div className="flex flex-col items-center">
                   <span className="text-[9px] text-gray-400 mb-1 font-semibold flex items-center gap-0.5">하행 <ArrowDown size={10} className="text-blue-500" style={{ transform: 'rotate(20deg)' }}/></span>
                   <span className={`text-[9px] px-2 py-0.5 rounded border transition-all ${dailyStatus.하행선 === '제출완료' ? 'bg-blue-600 text-white border-blue-600' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>{dailyStatus.하행선}</span>
                </div>
             </div>
          </div>

          <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-5">
            <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">1. 기본 정보 및 매출</h2>
            <div className="space-y-4">
               <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-gray-600">근무 매니저</label>
                  {!managersLoaded ? (
                    <div className="flex flex-col items-center justify-center py-6 gap-2 bg-gray-50 rounded-xl border border-gray-200">
                      <Loader2 className="animate-spin text-gray-400" size={22}/>
                      <p className="text-xs text-gray-400 text-center leading-relaxed">매니저 리스트를 불러오는 중입니다.<br/>잠시만 기다려주세요.</p>
                    </div>
                  ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {allManagers.map(m => (
                      <button
                        key={m}
                        onClick={() => { setFormData({...formData, worker: m}); setPinVerified(false); setPinInput(''); }}
                        className={`py-3 rounded-xl flex flex-col items-center gap-1 border-2 transition-all active:scale-95 ${formData.worker === m ? 'border-gray-900 bg-gray-900 shadow-md' : 'border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-white'}`}
                      >
                        <div className={`w-14 h-14 rounded-full overflow-hidden flex items-center justify-center transition-all ${formData.worker === m ? 'ring-2 ring-white ring-offset-1 ring-offset-gray-900' : ''}`}>
                          {managerAvatars[m]
                            ? <div className="w-full h-full">{managerAvatars[m]}</div>
                            : <div className={`w-full h-full rounded-full flex items-center justify-center text-lg font-bold ${formData.worker === m ? 'bg-gray-700 text-white' : 'bg-gray-200 text-gray-500'}`}>{m[0]}</div>
                          }
                        </div>
                        <span className={`text-[11px] font-bold tracking-tight ${formData.worker === m ? 'text-white' : 'text-gray-700'}`}>{m}</span>
                      </button>
                    ))}
                  </div>
                  )}
               </div>
               <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-gray-600">영업 위치</label>
                    <div className="flex gap-2">
                      {['상행선','하행선'].map(l=>(
                        <button key={l} onClick={()=>setFormData({...formData, location:l})} className={`px-5 py-2 rounded-lg text-xs font-medium border transition-all active:scale-95 flex items-center gap-1.5 ${formData.location === l ? (l === '상행선' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-blue-50 border-blue-200 text-blue-700') : 'bg-gray-50 border-gray-200 text-gray-600'}`}>
                           {l} {l === '상행선' ? <ArrowUp size={14} className={formData.location === l ? 'text-red-600' : 'text-gray-400'} style={{transform:'rotate(20deg)'}}/> : <ArrowDown size={14} className={formData.location === l ? 'text-blue-600' : 'text-gray-400'} style={{transform:'rotate(20deg)'}}/>}
                        </button>
                      ))}
                    </div>
                 </div>
            </div>

            <div className="space-y-3 pt-5 border-t border-gray-100">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 font-semibold pl-1">현금 매출(원)</label>
                  <input type="text" inputMode="numeric" value={formatComma(formData.sales.cash)} onChange={e=>setFormData({...formData, sales:{...formData.sales, cash:parseComma(e.target.value)}})} className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none font-bold text-right text-gray-900 text-base focus:ring-1 ring-gray-400" placeholder="0" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 font-semibold pl-1">카드 매출(원)</label>
                  <input type="text" inputMode="numeric" value={formatComma(formData.sales.card)} onChange={e=>setFormData({...formData, sales:{...formData.sales, card:parseComma(e.target.value)}})} className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none font-bold text-right text-gray-900 text-base focus:ring-1 ring-gray-400" placeholder="0" />
                </div>
              </div>
              {(() => {
                const totalNow = (Number(parseComma(formData.sales.cash))||0) + (Number(parseComma(formData.sales.card))||0);
                return (
                  <div className="p-3 bg-gray-900 rounded-xl flex justify-between items-center text-white shadow-sm mt-1">
                    <span className="text-xs font-semibold">오늘 마감 합계</span>
                    <span className="text-lg font-bold">{totalNow.toLocaleString()}원</span>
                  </div>
                );
              })()}
              <div className="space-y-1 mt-4 pt-4 border-t border-dashed border-gray-200">
                <label className="text-[10px] text-gray-500 font-semibold pl-1">포스기 종료 전 마지막 매출</label>
                <input type="text" inputMode="numeric" value={formatComma(formData.sales.finalPos)} onChange={e=>setFormData({...formData, sales:{...formData.sales, finalPos:parseComma(e.target.value)}})} className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none font-bold text-right text-gray-800 text-base" placeholder="0" />
                <p className="text-[9px] text-gray-400 pl-1">* 위 합계에 포함되지 않으며, 보고용으로 사용됩니다.</p>
              </div>
            </div>
          </section>

          <>
          <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-gray-800 border-l-4 border-emerald-600 pl-2">2. 동결건조칩 판매</h2>
            <div className="space-y-3">
              <p className="text-[10px] text-gray-400 pl-1">판매 개수를 입력하면 1개당 {CHIP_UNIT_PRICE.toLocaleString()}원으로 자동 계산됩니다.</p>
              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-500 font-semibold pl-1">면세 동결건조칩 판매 개수</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formData.chipSales.freeCount ?? ''}
                    onChange={e => setFormData(prev => ({ ...prev, chipSales: { ...prev.chipSales, freeCount: e.target.value.replace(/[^0-9]/g, '') } }))}
                    className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none font-bold text-right text-gray-800 text-base focus:ring-1 ring-gray-400"
                    placeholder="0"
                  />
                  <span className="text-sm text-gray-500 font-semibold shrink-0">개</span>
                </div>
                {Number(formData.chipSales.freeCount) > 0 && <p className="text-[11px] text-gray-500 text-right pr-6">= {(Number(formData.chipSales.freeCount) * CHIP_UNIT_PRICE).toLocaleString()}원</p>}
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] text-blue-500 font-semibold pl-1">과세 동결건조칩 판매 개수</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formData.chipSales.taxCount ?? ''}
                    onChange={e => setFormData(prev => ({ ...prev, chipSales: { ...prev.chipSales, taxCount: e.target.value.replace(/[^0-9]/g, '') } }))}
                    className="w-full p-3 bg-blue-50 rounded-xl border border-blue-200 outline-none font-bold text-right text-blue-800 text-base focus:ring-1 ring-blue-300"
                    placeholder="0"
                  />
                  <span className="text-sm text-blue-500 font-semibold shrink-0">개</span>
                </div>
                {Number(formData.chipSales.taxCount) > 0 && <p className="text-[11px] text-blue-500 text-right pr-6">= {(Number(formData.chipSales.taxCount) * CHIP_UNIT_PRICE).toLocaleString()}원</p>}
              </div>
            </div>
          </section>

          <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-gray-800 border-l-4 border-amber-600 pl-2">3. 쌍화차 판매</h2>
            <div className="space-y-3">
              <p className="text-[10px] text-gray-400 pl-1">판매 개수를 입력하면 1개당 {TEA_UNIT_PRICE.toLocaleString()}원으로 자동 계산됩니다.</p>
              <div className="space-y-1.5">
                <label className="text-[10px] text-amber-700 font-semibold pl-1">쌍화차 판매 개수</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formData.teaSales.count ?? ''}
                    onChange={e => setFormData(prev => ({ ...prev, teaSales: { ...prev.teaSales, count: e.target.value.replace(/[^0-9]/g, '') } }))}
                    className="w-full p-3 bg-amber-50 rounded-xl border border-amber-200 outline-none font-bold text-right text-amber-900 text-base focus:ring-1 ring-amber-300"
                    placeholder="0"
                  />
                  <span className="text-sm text-amber-700 font-semibold shrink-0">개</span>
                </div>
                {Number(formData.teaSales.count) > 0 && <p className="text-[11px] text-amber-700 text-right pr-6">= {(Number(formData.teaSales.count) * TEA_UNIT_PRICE).toLocaleString()}원</p>}
              </div>
              {(() => {
                const totalSales = (Number(parseComma(formData.sales.cash)) || 0) + (Number(parseComma(formData.sales.card)) || 0);
                const free = (Number(formData.chipSales.freeCount) || 0) * CHIP_UNIT_PRICE;
                const tax = (Number(formData.chipSales.taxCount) || 0) * CHIP_UNIT_PRICE;
                const tea = (Number(formData.teaSales.count) || 0) * TEA_UNIT_PRICE;
                const bbPop = totalSales - free - tax - tea;
                return (free > 0 || tax > 0 || tea > 0) ? (
                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 space-y-1.5">
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>총 판매금액</span>
                      <span className="font-semibold text-gray-700">{totalSales.toLocaleString()}원</span>
                    </div>
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>− 면세칩</span>
                      <span>{free.toLocaleString()}원</span>
                    </div>
                    <div className="flex justify-between text-xs text-blue-400">
                      <span>− 과세칩</span>
                      <span>{tax.toLocaleString()}원</span>
                    </div>
                    <div className="flex justify-between text-xs text-amber-700">
                      <span>− 쌍화차</span>
                      <span>{tea.toLocaleString()}원</span>
                    </div>
                    <div className="border-t border-orange-200 pt-1.5 flex justify-between items-center">
                      <span className="text-xs font-bold text-orange-700">뻥튀기 순매출</span>
                      <span className="text-base font-black text-orange-900">{bbPop.toLocaleString()}원</span>
                    </div>
                  </div>
                ) : null;
              })()}
            </div>
          </section>

          <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-5">
            <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">4. 재료 및 재고 현황</h2>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="space-y-1">
                <label className="text-[9px] text-gray-500 font-semibold pl-1">포장된 뻥튀기</label>
                <input type="number" value={formData.inventory.stockCount} onChange={e=>setFormData({...formData, inventory:{...formData.inventory, stockCount:e.target.value}})} className="w-full p-2.5 bg-gray-50 rounded-lg border border-gray-200 outline-none font-bold text-right text-gray-800 text-sm" placeholder="0" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] text-gray-500 font-semibold pl-1">사용 쌀(kg)</label>
                <input type="number" value={formData.inventory.usedRice} onChange={e=>setFormData({...formData, inventory:{...formData.inventory, usedRice:e.target.value}})} className="w-full p-2.5 bg-gray-50 rounded-lg border border-gray-200 outline-none font-bold text-right text-gray-800 text-sm" placeholder="0" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] text-red-500 font-semibold pl-1">로스(kg)</label>
                <input type="number" value={formData.inventory.loss} onChange={e=>setFormData({...formData, inventory:{...formData.inventory, loss:e.target.value}})} className="w-full p-2.5 bg-red-50 text-red-700 rounded-lg border border-red-200 outline-none font-bold text-right text-sm" placeholder="0" />
              </div>
            </div>
            
          </section>

          <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">5. 증빙 사진 촬영</h2>
              {isUploading && <Loader2 className="w-5 h-5 text-gray-600 animate-spin"/>}
            </div>
            <input ref={photoCameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={e=>handlePhotoChange(photoPickKeyRef.current, e)} />
            <input ref={photoAlbumRef} type="file" accept="image/*" className="hidden" onChange={e=>handlePhotoChange(photoPickKeyRef.current, e)} />
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {REPORT_PHOTO_SLOTS.map(p=>(
                <div key={p} onClick={()=>{ if(!isUploading) setPhotoPickSlot(p); }} className={`aspect-square rounded-xl border border-dashed flex flex-col items-center justify-center cursor-pointer overflow-hidden relative transition-all duration-200 ${formData.photos[p] ? 'bg-gray-50 border-gray-400' : 'bg-gray-50 border-gray-300 hover:bg-gray-100'}`}>
                  {formData.photos[p] ? <img src={formData.photos[p]} className="w-full h-full object-cover" /> : <div className="flex flex-col items-center opacity-50"><Camera size={24} className="text-gray-700 mb-1"/><span className="text-[10px] text-gray-700 font-semibold">{photoNames[p]}</span></div>}
                  {formData.photos[p] && <div className="absolute inset-0 bg-black/5 flex items-center justify-center"><CheckCircle2 className="text-white drop-shadow-md" size={32}/></div>}
                </div>
              ))}
            </div>
          </section>


          <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-5">
            <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">6. 체크 항목</h2>
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-800">특이사항이 있나요?</p>
              <div className="flex gap-2">
                <button onClick={()=>setFormChecklist(f=>({...f,q3:true}))} className={`flex-1 py-3 rounded-xl border text-sm font-semibold transition-all ${formChecklist.q3===true?'bg-gray-900 text-white border-gray-900':'bg-gray-50 border-gray-200 text-gray-500'}`}>예</button>
                <button onClick={()=>setFormChecklist(f=>({...f,q3:false,q3Text:''}))} className={`flex-1 py-3 rounded-xl border text-sm font-semibold transition-all ${formChecklist.q3===false?'bg-gray-900 text-white border-gray-900':'bg-gray-50 border-gray-200 text-gray-500'}`}>아니요</button>
              </div>
              {formChecklist.q3===true && (
                <textarea rows={2} value={formChecklist.q3Text} onChange={e=>setFormChecklist(f=>({...f,q3Text:e.target.value}))} className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none text-sm text-gray-800 focus:ring-1 ring-gray-400 mt-1" placeholder="특이사항을 적어주세요 (예: 부족한 물품, 기계 이상 등)" />
              )}
            </div>
          </section>

          <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-gray-800 border-l-4 border-gray-800 pl-2">7. 근무 시간</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-500 font-semibold pl-1">출근 시각</label>
                <select
                  value={formData.workStart}
                  onChange={e => setFormData(f => ({ ...f, workStart: e.target.value }))}
                  className="w-full p-3 bg-gray-50 rounded-xl border-2 border-gray-200 outline-none font-bold text-gray-900 text-base focus:border-gray-500"
                >
                  <option value="">선택</option>
                  {TIME_OPTIONS_30.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-500 font-semibold pl-1">퇴근 시각</label>
                <select
                  value={formData.workEnd}
                  onChange={e => setFormData(f => ({ ...f, workEnd: e.target.value }))}
                  className="w-full p-3 bg-gray-50 rounded-xl border-2 border-gray-200 outline-none font-bold text-gray-900 text-base focus:border-gray-500"
                >
                  <option value="">선택</option>
                  {TIME_OPTIONS_30.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
          </section>

          </>

          <div className="pt-6 pb-8">
            <button onClick={submitReport} disabled={isSubmitting || isUploading} className={`w-full py-5 rounded-2xl font-bold text-lg text-white shadow-sm transition-all transform active:scale-95 flex items-center justify-center gap-2 ${isSubmitting||isUploading?'bg-gray-400 border-gray-400':'bg-gray-900 hover:bg-gray-800'}`}>
              {isSubmitting ? <Loader2 className="animate-spin" size={24}/> : null} {isSubmitting ? '전송 중...' : '보고서 제출 완료'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <NavigationMenu />
      {renderView()}
      {showSubmitModal && (
        <div className="fixed inset-0 bg-black/80 z-[300] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-gray-200 animate-in zoom-in-95">
            <div className="p-10 text-center">
              <div className="bg-gray-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6"><CheckCircle2 size={48} className="text-gray-800"/></div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-3">수고하셨습니다!</h3>
              <p className="text-gray-500 text-sm leading-relaxed">오늘도 열심히 일해주셔서<br/>감사합니다 😊</p>
            </div>

            <div className="px-6 pb-8">
              <button onClick={() => window.location.reload()} className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-base active:scale-95 transition-all">메인으로 돌아가기</button>
            </div>
          </div>
        </div>
      )}
      {photoPickSlot && (
        <div className="fixed inset-0 z-[400] flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={()=>setPhotoPickSlot(null)}>
          <div className="bg-white w-full max-w-md rounded-t-3xl p-6 pb-10 space-y-3 animate-in slide-in-from-bottom-4 duration-200" onClick={e=>e.stopPropagation()}>
            <p className="text-center text-sm font-bold text-gray-700 mb-2">{photoNames[photoPickSlot]}</p>
            <button onClick={()=>{ photoPickKeyRef.current=photoPickSlot; photoCameraRef.current.value=''; photoCameraRef.current.click(); setPhotoPickSlot(null); }} className="w-full py-4 bg-gray-900 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2">
              <Camera size={18}/> 카메라로 촬영
            </button>
            <button onClick={()=>{ photoPickKeyRef.current=photoPickSlot; photoAlbumRef.current.value=''; photoAlbumRef.current.click(); setPhotoPickSlot(null); }} className="w-full py-4 bg-gray-100 text-gray-800 rounded-2xl font-bold text-sm flex items-center justify-center gap-2">
              <ImageIcon size={18}/> 앨범에서 선택
            </button>
            <button onClick={()=>setPhotoPickSlot(null)} className="w-full py-3 text-gray-400 text-sm font-medium">취소</button>
          </div>
        </div>
      )}
      {alertMessage && (
        <div className="fixed inset-0 bg-black/60 z-[310] flex items-center justify-center p-6 backdrop-blur-sm" onClick={()=>setAlertMessage('')}>
          <div className="bg-white p-8 rounded-3xl w-full max-w-sm text-center shadow-xl animate-in zoom-in-95" onClick={e=>e.stopPropagation()}>
            <div className="bg-gray-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"><AlertCircle size={40} className="text-gray-800"/></div>
            <p className="text-gray-900 font-semibold text-base mb-8 whitespace-pre-wrap">{String(alertMessage)}</p>
            <button onClick={()=>setAlertMessage('')} className="w-full bg-gray-900 text-white py-4 rounded-xl font-bold text-sm active:scale-95 transition-all">확인</button>
          </div>
        </div>
      )}
      {selectedPhoto && (
        <div className="fixed inset-0 bg-black/90 z-[100] flex flex-col items-center justify-center p-4 animate-in fade-in" onClick={()=>setSelectedPhoto(null)}>
          <div className="absolute top-6 right-6 flex gap-4">
             <a href={selectedPhoto.url} download={`하트뻥튀기_${selectedPhoto.date}_${selectedPhoto.name}.jpg`} className="p-3 bg-white/20 rounded-lg text-white hover:bg-white/30 transition-colors" onClick={e=>e.stopPropagation()}><Download size={24}/></a>
             <button className="p-3 bg-white/20 rounded-lg text-white hover:bg-white/30 transition-colors"><X size={24}/></button>
          </div>
          <img src={selectedPhoto.url} className="max-w-full max-h-[75vh] rounded-2xl shadow-xl animate-in zoom-in-95" />
          <div className="text-center mt-6 text-white animate-in slide-in-from-bottom-4">
            <p className="text-xl mb-1 font-bold">{String(selectedPhoto.name)}</p>
            <p className="text-gray-400 text-sm font-medium">{String(selectedPhoto.date)} | {String(selectedPhoto.worker)} MANAGER</p>
          </div>
        </div>
      )}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/85 z-[200] flex items-center justify-center p-8 backdrop-blur-md animate-in fade-in duration-200 font-black font-black font-black font-black">
           <div className="bg-white p-12 rounded-[56px] w-full max-w-sm text-center border-[10px] border-red-600 shadow-2xl animate-in zoom-in-95 duration-300 font-black font-black font-black">
              <div className="bg-red-50 w-28 h-28 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner font-black"><AlertCircle size={64} className="text-red-600"/></div>
              <p className="font-black text-gray-900 mb-12 text-3xl tracking-tight leading-tight font-black">정말 이 항목을<br/>영구 삭제하시겠습니까?</p>
              <div className="flex gap-4 font-black font-black font-black">
                 <button onClick={()=>{setDeleteConfirmId(null); setDeleteTargetType(null);}} className="flex-1 py-6 bg-gray-100 rounded-[28px] font-black text-xl text-gray-500 hover:bg-gray-200 transition-colors font-black font-black">취소</button>
                 <button onClick={executeDelete} className="flex-1 py-6 bg-red-600 rounded-[28px] font-black text-xl text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-500/50">삭제 승인</button>
              </div>
           </div>
        </div>
      )}

      {/* 날짜 변경 비밀번호 모달 */}
      {showDatePwd && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
            <h3 className="text-base font-black text-gray-900 text-center">날짜 변경</h3>
            {!datePwdVerified ? (
              <>
                <p className="text-xs text-gray-500 text-center">관리자 비밀번호를 입력하세요</p>
                <input
                  type="password"
                  value={datePwdInput}
                  onChange={e => setDatePwdInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { if (datePwdInput === ADMIN_PWD) { setDatePwdVerified(true); setDatePwdError(false); } else { setDatePwdError(true); } } }}
                  placeholder="비밀번호"
                  className="w-full text-center text-xl font-bold border-2 border-gray-300 rounded-xl p-3 focus:outline-none focus:border-gray-600 tracking-widest"
                />
                {datePwdError && <p className="text-xs text-red-500 text-center">비밀번호가 올바르지 않습니다</p>}
                <div className="flex gap-2">
                  <button onClick={() => { setShowDatePwd(false); setDatePwdInput(''); setDatePwdError(false); }}
                    className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-600">취소</button>
                  <button onClick={() => { if (datePwdInput === ADMIN_PWD) { setDatePwdVerified(true); setDatePwdError(false); } else { setDatePwdError(true); } }}
                    className="flex-1 py-3 rounded-xl bg-gray-900 text-white text-sm font-bold">확인</button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-gray-500 text-center">변경할 날짜를 선택하세요</p>
                <input
                  type="date"
                  value={attendanceForm.date}
                  onChange={e => setAttendanceForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full text-center text-lg font-bold border-2 border-gray-300 rounded-xl p-3 focus:outline-none focus:border-gray-600"
                />
                <button onClick={() => { setShowDatePwd(false); setDatePwdInput(''); setDatePwdVerified(false); }}
                  className="w-full py-3 rounded-xl bg-gray-900 text-white text-sm font-bold">완료</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 단기근로계약서 모달 */}
      {showAttendanceContract && (() => {
        const managerProfile = dbManagers.find(m => m.name === attendanceForm.worker);
        const workerPhone = managerProfile?.phone || '';
        const workerRate = managerProfile?.hourlyRate || HOURLY_RATE;
        const atWc = calcWorkFromTimes(attendanceForm.workStart, attendanceForm.workEnd, workerRate);
        const atPension  = (atWc && !attendanceForm.isTemp) ? Math.round(atWc.dailyPay * PENSION_RATE) : 0;
        const atHealth   = (atWc && !attendanceForm.isTemp) ? Math.round(atWc.dailyPay * HEALTH_RATE)  : 0;
        const atEmpIns   = (atWc && !attendanceForm.isTemp) ? Math.round(atWc.dailyPay * empInsRateFor(attendanceForm.date)) : 0;
        const atInsTotal = atPension + atHealth + atEmpIns;
        const atNetPay   = atWc ? atWc.dailyPay - atInsTotal : 0;
        const today = attendanceForm.date;
        return (
        <div className="fixed inset-0 bg-black/70 z-50 overflow-y-auto">
          <div className="bg-white min-h-screen flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 sticky top-0 bg-white z-10">
              <h3 className="text-base font-black text-gray-900">단기근로계약서</h3>
              <button onClick={()=>setShowAttendanceContract(false)} className="text-gray-400 text-2xl leading-none">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 text-[11px] text-gray-700 leading-relaxed">
              <p className="text-center font-bold text-sm text-gray-900">단 기 근 로 계 약 서</p>
              <p className="text-center text-[10px] text-gray-500">사업주(이하 "갑")와 근로자(이하 "을")는 다음과 같이 단기근로계약을 체결합니다.</p>
              <table className="w-full border-collapse text-[10.5px]">
                <tbody>
                  <tr><td className="border border-gray-300 bg-gray-50 px-2 py-1.5 font-bold w-[32%]">사업주</td><td className="border border-gray-300 px-2 py-1.5">{EMPLOYER_INFO.bizName} 대표 {EMPLOYER_INFO.ceo}</td></tr>
                  <tr><td className="border border-gray-300 bg-gray-50 px-2 py-1.5 font-bold">근로자 성명</td><td className="border border-gray-300 px-2 py-1.5">{attendanceForm.worker}</td></tr>
                  {workerPhone && <tr><td className="border border-gray-300 bg-gray-50 px-2 py-1.5 font-bold">연락처</td><td className="border border-gray-300 px-2 py-1.5">{workerPhone}</td></tr>}
                  <tr><td className="border border-gray-300 bg-gray-50 px-2 py-1.5 font-bold">근로계약기간</td><td className="border border-gray-300 px-2 py-1.5">{today} (1일 단기)</td></tr>
                  <tr><td className="border border-gray-300 bg-gray-50 px-2 py-1.5 font-bold">근무장소</td><td className="border border-gray-300 px-2 py-1.5">처인휴게소 {attendanceForm.location && `(${attendanceForm.location})`}</td></tr>
                  <tr><td className="border border-gray-300 bg-gray-50 px-2 py-1.5 font-bold">업무내용</td><td className="border border-gray-300 px-2 py-1.5">{EMPLOYER_INFO.jobDesc}</td></tr>
                  <tr><td className="border border-gray-300 bg-gray-50 px-2 py-1.5 font-bold">근무시간</td><td className="border border-gray-300 px-2 py-1.5">
                    {attendanceForm.workStart||'—'} ~ {attendanceForm.workEnd||'—'}
                    {atWc && <><br/><span className="text-gray-500">총 {fmtH(atWc.totalHours)}시간 · 휴게 {atWc.breakHours*60}분(무급) · 유급 {fmtH(atWc.paidHours)}시간</span></>}
                  </td></tr>
                  <tr><td className="border border-gray-300 bg-gray-50 px-2 py-1.5 font-bold">임금</td><td className="border border-gray-300 px-2 py-1.5">
                    시급 {workerRate.toLocaleString()}원
                    {atWc && <table className="w-full border-collapse mt-1.5 mb-1 text-[10px]">
                      <tbody>
                        <tr><td className="py-0.5 text-gray-500">일급</td><td className="py-0.5 text-right font-bold">{atWc.dailyPay.toLocaleString()}원</td></tr>
                        {!attendanceForm.isTemp && <>
                          <tr><td className="py-0.5 text-red-600">국민연금 4.75% <span className="text-gray-400">*</span></td><td className="py-0.5 text-right text-red-600">-{atPension.toLocaleString()}원</td></tr>
                          <tr><td className="py-0.5 text-red-600">건강보험 3.595%+장기요양 0.472% <span className="text-gray-400">*</span></td><td className="py-0.5 text-right text-red-600">-{atHealth.toLocaleString()}원</td></tr>
                          <tr><td className="py-0.5 text-red-600">고용보험 0.9% <span className="text-gray-400">*</span></td><td className="py-0.5 text-right text-red-600">-{atEmpIns.toLocaleString()}원</td></tr>
                          <tr className="border-t border-gray-300"><td className="pt-1 font-bold">실지급 예상액 <span className="text-gray-400">*</span></td><td className="pt-1 text-right font-bold text-blue-700">{atNetPay.toLocaleString()}원</td></tr>
                        </>}
                      </tbody>
                    </table>}
                    {attendanceForm.isTemp
                      ? <span className="text-[9.5px] text-green-600 font-bold">※ 1일 단기(급구) — 사회보험 공제 없음, 일급 전액 지급</span>
                      : <span className="text-[9.5px] text-gray-400">* 사회보험 가입기준 해당자에 한함</span>
                    }<br/>
                    지급일: 근무일로부터 7일 이내 · 지급방법: 계좌이체
                  </td></tr>
                  <tr><td className="border border-gray-300 bg-gray-50 px-2 py-1.5 font-bold">휴게시간</td><td className="border border-gray-300 px-2 py-1.5">4시간 근무 시마다 30분의 휴게시간(무급)이 부여됩니다.</td></tr>
                </tbody>
              </table>
              <div className="space-y-2 text-[10.5px]">
                <p className="font-bold">【지급 제외 사항】</p>
                <p>근무자의 개인사정이나 매장의 사정으로 근무시간이 단축되거나 결근이 생기는 경우에는 해당 시간만큼 시급을 제외하고 지급한다.</p>
                <p className="font-bold pt-1">【근무 준칙 및 위생·복장】</p>
                <p>① 근태 및 응대: "을"은 철저한 위생을 유지하고 고객에게 친절히 응대해야 한다.</p>
                <p>② 복장 규정: 손톱, 두발 및 복장 단정을 철저히 하며, 슬리퍼 착용(크록스 포함)은 절대 금지한다.</p>
                <p>③ 비밀 유지: 근무 중 알게 된 뻥튀기 영업, 서비스 노하우, 매출 및 "을"의 시급·일급 등 급여 정보는 대외비로 하며 외부로 유출하지 않는다.</p>
                <p>④ 결제 및 전산: 고객의 상품 구매 시 계좌이체 결제는 절대 불가함을 안내해야 한다. 현금 거래 시 반드시 포스기(POS)에 입력해야 하며, 현금 결제 누락 적발 시 민형사상 책임을 질 수 있다.</p>
                <p>⑤ 물품 제공: "갑"은 "을"에게 앞치마, 팔토시, 위생 마스크, 이어플러그를 제공하며 "을"은 근무 중 이를 착용해야 한다.</p>
                <p>⑥ 보고 의무: "을"은 "갑"이 제시한 링크를 통해 매 근무일 출근 및 마감 보고를 성실하게 제출할 의무가 있다.</p>
                <p className="font-bold pt-1">【안전 및 기계 관리】</p>
                <p>① 기계 청소: 뻥튀기 기계 및 팝콘 기계는 5시간 가동 시 1회 청소를 원칙으로 한다.</p>
                <p>② 작업자 안전: "을"은 기계 가동 시 화상 및 손 끼임 사고가 발생하지 않도록 각별히 유의한다.</p>
                <p>③ 고객 안전 제재: 고객이 기계에 가까이 오거나 기계를 향해 손을 뻗으려고 할 때, "을"은 사고 예방을 위해 반드시 이를 제재해야 한다.</p>
                <p className="font-bold pt-1">【필수 서류 제출】</p>
                <p>"을"은 식품위생법에 따라 근무 시작 전 반드시 유효한 보건증(건강진단결과서)을 "갑"에게 제출해야 한다. 보건증의 유효기간이 종료된 경우, 갱신된 보건증을 즉시 제출해야 한다.</p>
                {attendanceForm.isTemp ? (
                  <div className="mt-1 bg-green-50 border-l-4 border-green-500 px-3 py-2 rounded">
                    <p className="font-bold text-green-700">【사회보험 미적용 안내 (1일 단기 급구)】</p>
                    <p className="text-green-700 mt-0.5">본 계약은 1일 단기근무(급구)로, 국민연금 및 건강보험 근로자 부담분을 공제하지 않습니다. 일급 전액을 지급합니다.</p>
                  </div>
                ) : (<>
                  <p className="font-bold pt-1">【사회보험 적용 기준】</p>
                  <p>아래 기준에 해당하는 경우 사회보험료(근로자 부담분)를 임금에서 공제하고 지급합니다.</p>
                  <table className="w-full border-collapse mt-1 text-[10px]">
                    <thead>
                      <tr className="bg-blue-50"><th className="border border-gray-300 px-1.5 py-1 text-left w-[28%]">구분</th><th className="border border-gray-300 px-1.5 py-1 text-left">가입 기준</th><th className="border border-gray-300 px-1.5 py-1 text-right">근로자 부담</th></tr>
                    </thead>
                    <tbody>
                      <tr><td className="border border-gray-300 px-1.5 py-1">국민연금</td><td className="border border-gray-300 px-1.5 py-1">월 근로일수 8일 이상 또는 근로시간 60시간 이상, 또는 월소득 220만 원 이상</td><td className="border border-gray-300 px-1.5 py-1 text-right">4.75%</td></tr>
                      <tr><td className="border border-gray-300 px-1.5 py-1">건강보험<br/><span className="text-gray-500">(장기요양 포함)</span></td><td className="border border-gray-300 px-1.5 py-1">월 근로일수 8일 이상 또는 근로시간 60시간 이상</td><td className="border border-gray-300 px-1.5 py-1 text-right">3.595%+0.472%</td></tr>
                      <tr><td className="border border-gray-300 px-1.5 py-1">고용보험</td><td className="border border-gray-300 px-1.5 py-1">근로자 원칙 가입 (월 60시간 미만 단시간 근로자는 3개월 이상 계속 근로 시 가입)</td><td className="border border-gray-300 px-1.5 py-1 text-right">0.9%</td></tr>
                    </tbody>
                  </table>
                  <p className="text-gray-500 mt-0.5">사업주(갑)도 동일한 비율을 부담합니다.</p>
                </>)}
              </div>
              <p className="text-center text-[10px] text-gray-600 pt-2">{today}</p>
              <div className="flex justify-between gap-3 text-[10px]">
                <div className="leading-relaxed">
                  <p className="font-bold text-[11px] mb-1">사업주 (갑)</p>
                  <p>상호: {EMPLOYER_INFO.bizName}</p>
                  <p>주소: {EMPLOYER_INFO.address}</p>
                  <p>사업자: {EMPLOYER_INFO.bizNo}</p>
                  <div className="flex items-center gap-2">
                    <p>대표자: {EMPLOYER_INFO.ceo}</p>
                    <img src={CEO_SIGNATURE_URL} alt="대표 서명" className="h-9"/>
                  </div>
                </div>
                <div className="leading-relaxed text-right">
                  <p className="font-bold text-[11px] mb-1">근로자 (을)</p>
                  <p>성명: {attendanceForm.worker}</p>
                  {workerPhone && <p>연락처: {workerPhone}</p>}
                  {managerProfile?.rrn && <p>주민등록번호: {managerProfile.rrn}</p>}
                  <p className="mt-1">서명:</p>
                  {contractSigUrl
                    ? <img src={contractSigUrl} alt="서명" className="h-10 ml-auto mt-1 block"/>
                    : <div className="w-24 h-10 border-b-2 border-gray-400 ml-auto mt-1"/>}
                </div>
              </div>
              {!attendanceContractSaved && (
                <div className="border-t border-gray-200 pt-3">
                  <p className="text-[11px] font-bold text-gray-700 mb-1">근로자 서명</p>
                  <p className="text-[10px] text-gray-400 mb-2">아래 영역에 서명해 주세요</p>
                  <div className="border-2 border-dashed border-gray-300 rounded-xl overflow-hidden bg-gray-50">
                    <canvas ref={signatureCanvasRef} width={320} height={90} className="w-full touch-none" style={{display:'block'}}
                      onMouseDown={startSign} onMouseMove={drawSign} onMouseUp={endSign} onMouseLeave={endSign}
                      onTouchStart={startSign} onTouchMove={drawSign} onTouchEnd={endSign}/>
                  </div>
                  <button onClick={clearSign} className="mt-1.5 text-[10px] text-gray-400 underline">서명 지우기</button>
                </div>
              )}
            </div>
            <div className="px-5 py-4 border-t border-gray-200 bg-white">
              {attendanceContractSaved ? (
                <button onClick={()=>setShowAttendanceContract(false)} className="w-full py-4 font-black text-sm rounded-2xl bg-gray-900 text-white active:scale-95 transition-all">닫기</button>
              ) : (
                <button
                  disabled={!contractSigUrl}
                  onClick={()=>{setAttendanceForm(f=>({...f,contractSig:contractSigUrl}));setAttendanceContractSaved(true);setShowAttendanceContract(false);}}
                  className={`w-full py-4 font-black text-sm rounded-2xl transition-all ${contractSigUrl?'bg-gray-900 text-white active:scale-95':'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                >
                  {contractSigUrl ? '서명 저장하고 닫기' : '서명 후 닫기 가능합니다'}
                </button>
              )}
            </div>
          </div>
        </div>
        );
      })()}
    </>
  );
}