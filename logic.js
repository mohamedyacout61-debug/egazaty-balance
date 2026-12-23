// منطق حساب رصيد الإجازات — دوال نقية قابلة للاختبار
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EgazatyLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // أنواع التعليمة على اليوم
  var TYPES = {
    regular:       { label: 'إجازة اعتيادي',      short: 'اعتيادي',   color: '#2563eb' },
    casual:        { label: 'إجازة عارضة',        short: 'عارضة',     color: '#9333ea' },
    secondary:     { label: 'إجازة ثانوي',        short: 'ثانوي',     color: '#db2777' },
    hours_leave:   { label: 'إجازة من الساعات',   short: 'إجازة ٨س',  color: '#b45309' },
    half_hours:    { label: 'إذن نص يوم (ساعات)', short: 'إذن ٤س',    color: '#d97706' },
    half_regular:  { label: 'إذن نص يوم (اعتيادي)', short: 'إذن ½',   color: '#ea580c' },
    overtime_full: { label: 'إضافي كامل',         short: 'إضافي',     color: '#059669' },
    overtime_rest: { label: 'إضافي بدل راحة',     short: 'بدل راحة',  color: '#0d9488' }
  };

  // أثر كل نوع على الأرصدة الأربعة
  var EFFECTS = {
    regular:       { regular: -1,   casual: 0, secondary: 0, hours: 0 },
    casual:        { regular: 0,    casual: -1, secondary: 0, hours: 0 },
    secondary:     { regular: 0,    casual: 0, secondary: -1, hours: 0 },
    hours_leave:   { regular: 0,    casual: 0, secondary: 0, hours: -8 },
    half_hours:    { regular: 0,    casual: 0, secondary: 0, hours: -4 },
    half_regular:  { regular: -0.5, casual: 0, secondary: 0, hours: 0 },
    overtime_full: { regular: 0,    casual: 0, secondary: 0, hours: 0 },
    overtime_rest: { regular: 0,    casual: 0, secondary: 0, hours: 8 }
  };

  var KEYS = ['regular', 'casual', 'secondary', 'hours'];

  function num(v) {
    var n = parseFloat(v);
    return isFinite(n) ? n : 0;
  }

  // initial: {regular, casual, secondary, hours}
  // entries: { 'YYYY-MM-DD': 'regular' | ... }
  function computeBalances(initial, entries) {
    var bal = {};
    KEYS.forEach(function (k) { bal[k] = num(initial && initial[k]); });
    var used = { regular: 0, casual: 0, secondary: 0, hours: 0 };
    var counts = {};
    Object.keys(TYPES).forEach(function (t) { counts[t] = 0; });
    if (entries) {
      Object.keys(entries).forEach(function (date) {
        var type = entries[date];
        var eff = EFFECTS[type];
        if (!eff) return;
        counts[type] += 1;
        KEYS.forEach(function (k) {
          bal[k] += eff[k];
          if (eff[k] < 0) used[k] += -eff[k];
        });
      });
    }
    // تقريب لتلافي كسور الفاصلة العائمة
    KEYS.forEach(function (k) {
      bal[k] = Math.round(bal[k] * 100) / 100;
      used[k] = Math.round(used[k] * 100) / 100;
    });
    return { balances: bal, used: used, counts: counts };
  }

  // تنبيهات: سالب أو قرب يخلص (يومين أو أقل للأيام، 8 ساعات أو أقل للساعات)
  function warnings(balances) {
    var out = [];
    var names = { regular: 'الاعتيادي', casual: 'العارضة', secondary: 'الثانوي', hours: 'الساعات' };
    KEYS.forEach(function (k) {
      var limit = k === 'hours' ? 8 : 2;
      if (balances[k] < 0) out.push({ key: k, level: 'negative', text: 'رصيد ' + names[k] + ' بقى سالب (' + fmt(balances[k]) + ')' });
      else if (balances[k] <= limit) out.push({ key: k, level: 'low', text: 'رصيد ' + names[k] + ' قرب يخلص، فاضل ' + fmt(balances[k]) + (k === 'hours' ? ' ساعة' : ' يوم') });
    });
    return out;
  }

  function fmt(n) {
    n = Math.round(num(n) * 100) / 100;
    if (n === Math.floor(n)) return String(n);
    return String(n).replace(/\.5$/, '.5');
  }


  // ===== الورديات (منقولة من تطبيق «ورديتي إيه؟» بنفس البيانات والدوال) =====
  // كل يوم 4 حروف: موضع الحرف = الوردية (0 ليل، 1 صبح، 2 عصر، 3 راحة) والحرف = الفريق
  var SHIFT_START = Date.UTC(2026, 10, 5);
  var SHIFT_DATA = "ADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCAADCBADBCADBCACBDACBDDCBADCABDCABDBACDBACCBADCBDACBDACADBCADBBADCBACDBACDBDCABDCA";
  var SHIFT_NAMES = ['ليل', 'صبح', 'عصر', 'راحة'];
  var CREWS = ['A', 'B', 'C', 'D'];

  function shiftDayData(ms) {
    var i = Math.round((ms - SHIFT_START) / 86400000);
    var floor = Math.round((Date.UTC(2026, 0, 1) - SHIFT_START) / 86400000);
    if (i < floor) return null;
    if (i >= 0) {
      if (i * 4 + 4 > SHIFT_DATA.length) return null;
      return SHIFT_DATA.substr(i * 4, 4);
    }
    var j = ((i % 20) + 20) % 20;
    return SHIFT_DATA.substr(j * 4, 4);
  }

  function parseIso(s) {
    var p = String(s).split('-');
    if (p.length !== 3) return null;
    var ms = Date.UTC(+p[0], +p[1] - 1, +p[2]);
    return isFinite(ms) ? ms : null;
  }

  // وردية فريق في يوم: {pos, name, isRest, isFirstRest, restPos, restLen} أو null برّه النطاق
  function crewShift(dateStr, crew) {
    if (CREWS.indexOf(crew) < 0) return null;
    var ms = parseIso(dateStr);
    if (ms === null) return null;
    var s = shiftDayData(ms);
    if (!s) return null;
    var pos = s.indexOf(crew);
    var out = { pos: pos, name: SHIFT_NAMES[pos], isRest: pos === 3, isFirstRest: false, restPos: 0, restLen: 0 };
    if (pos === 3) {
      var back = 0, fwd = 0, t;
      t = ms; while (true) { t -= 86400000; var ps = shiftDayData(t); if (ps && ps.indexOf(crew) === 3) back++; else break; }
      t = ms; while (true) { t += 86400000; var ns = shiftDayData(t); if (ns && ns.indexOf(crew) === 3) fwd++; else break; }
      out.restPos = back + 1;
      out.restLen = back + 1 + fwd;
      out.isFirstRest = back === 0;
    }
    return out;
  }

  return { TYPES: TYPES, EFFECTS: EFFECTS, KEYS: KEYS, CREWS: CREWS, computeBalances: computeBalances, warnings: warnings, fmt: fmt, crewShift: crewShift };
});
