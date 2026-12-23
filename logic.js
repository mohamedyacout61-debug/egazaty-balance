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

  // ===== التقرير الشهري بنظام الشركة: الشهر من 23 إلى 22 ويسمى بشهر نهايته =====
  var MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(y, m, d) { return y + '-' + pad2(m + 1) + '-' + pad2(d); }

  // فترة شهر مسمى (year, month 0-11): من 23 الشهر اللي قبله إلى 22 الشهر المسمى
  function periodRange(year, month) {
    var startY = month === 0 ? year - 1 : year;
    var startM = month === 0 ? 11 : month - 1;
    return {
      year: year, month: month,
      start: isoOf(startY, startM, 23),
      end: isoOf(year, month, 22),
      label: 'شهر ' + MONTHS_AR[month] + ' ' + year,
      rangeLabel: 'من 23 ' + MONTHS_AR[startM] + ' ' + startY + ' إلى 22 ' + MONTHS_AR[month] + ' ' + year
    };
  }

  // الشهر المسمى اللي بيقع فيه تاريخ معين: يوم 23 فأكثر يروح للشهر اللي بعده
  function periodOfDate(dateStr) {
    var p = String(dateStr).split('-');
    var y = +p[0], m = +p[1] - 1, d = +p[2];
    if (d >= 23) { m += 1; if (m === 12) { m = 0; y += 1; } }
    return periodRange(y, m);
  }

  // تقرير فترة: counts لكل نوع + مجاميع الإجازة والإضافي وحركة الساعات
  function monthlyReport(entries, year, month) {
    var period = periodRange(year, month);
    var counts = {};
    Object.keys(TYPES).forEach(function (t) { counts[t] = 0; });
    if (entries) {
      Object.keys(entries).forEach(function (date) {
        if (date < period.start || date > period.end) return;
        var type = entries[date];
        if (counts.hasOwnProperty(type)) counts[type] += 1;
      });
    }
    var leaveDays = counts.regular + counts.casual + counts.secondary + counts.hours_leave;
    var hoursAdded = counts.overtime_rest * 8;
    var hoursDeducted = counts.hours_leave * 8 + counts.half_hours * 4;
    return {
      period: period,
      counts: counts,
      leaveDays: leaveDays,
      halfCount: counts.half_hours + counts.half_regular,
      halfHoursDeducted: counts.half_hours * 4,
      halfRegularDeducted: counts.half_regular * 0.5,
      overtimeFullDays: counts.overtime_full,
      overtimeRestDays: counts.overtime_rest,
      overtimeDays: counts.overtime_full + counts.overtime_rest,
      hoursAdded: hoursAdded,
      hoursDeducted: hoursDeducted,
      hoursNet: hoursAdded - hoursDeducted
    };
  }

  // نص التقرير جاهز للنسخ والواتساب
  function reportText(report, balances) {
    var c = report.counts;
    var lines = [];
    lines.push('📊 تقرير ' + report.period.label + ' (' + report.period.rangeLabel + ')');
    lines.push('محمد ياقوت — قسم الخلاط');
    lines.push('');
    lines.push('🌴 الإجازات: ' + fmt(report.leaveDays) + ' يوم');
    lines.push('• اعتيادي: ' + fmt(c.regular) + ' يوم');
    lines.push('• عارضة: ' + fmt(c.casual) + ' يوم');
    lines.push('• ثانوي: ' + fmt(c.secondary) + ' يوم');
    lines.push('• إجازة من الساعات: ' + fmt(c.hours_leave) + ' يوم (−' + fmt(c.hours_leave * 8) + ' ساعة)');
    lines.push('• إذن نص يوم: ' + fmt(report.halfCount) + ' مرة' +
      (report.halfCount ? ' (خصم ' + fmt(report.halfHoursDeducted) + ' ساعة و' + fmt(report.halfRegularDeducted) + ' يوم اعتيادي)' : ''));
    lines.push('');
    lines.push('💪 الإضافي: ' + fmt(report.overtimeDays) + ' يوم');
    lines.push('• إضافي كامل: ' + fmt(report.overtimeFullDays) + ' يوم');
    lines.push('• إضافي بدل راحة: ' + fmt(report.overtimeRestDays) + ' يوم (+' + fmt(report.hoursAdded) + ' ساعة)');
    lines.push('');
    lines.push('⏰ حركة الساعات في الشهر: زادت ' + fmt(report.hoursAdded) + ' ساعة، واتخصم ' + fmt(report.hoursDeducted) +
      ' ساعة، والصافي ' + (report.hoursNet > 0 ? '+' : '') + fmt(report.hoursNet) + ' ساعة');
    if (balances) {
      lines.push('');
      lines.push('📌 الرصيد المتبقي دلوقتي: اعتيادي ' + fmt(balances.regular) + ' يوم، عارضة ' + fmt(balances.casual) +
        ' يوم، ثانوي ' + fmt(balances.secondary) + ' يوم، ساعات ' + fmt(balances.hours) + ' ساعة');
    }
    return lines.join('\n');
  }

  // ===== العطلات الرسمية المصرية 2026-2028 (منقولة من تطبيق «ورديتي إيه؟» بنفس القائمة) =====
  // العيدان ووقفة عرفات ثابتة في أيامها. باقي العطلات يقدر الفني يبدلها بين:
  // في يومها (الافتراضي) / مرحلة للخميس اللي بعدها / مش عطلة السنة دي.
  // مواعيد العيدين وبعض العطلات الهجرية فلكية متوقعة وتتأكد رسميًا قربها.
  var HOLIDAYS = [
    { id: '2026-01-07', date: '2026-01-07', name: 'عيد الميلاد المجيد', eid: false },
    { id: '2026-01-25', date: '2026-01-25', name: 'عيد الشرطة وثورة 25 يناير', eid: false },
    { id: '2026-03-20', date: '2026-03-20', name: 'عيد الفطر المبارك', eid: true },
    { id: '2026-03-21', date: '2026-03-21', name: 'عيد الفطر المبارك', eid: true },
    { id: '2026-03-22', date: '2026-03-22', name: 'عيد الفطر المبارك', eid: true },
    { id: '2026-04-13', date: '2026-04-13', name: 'شم النسيم', eid: false },
    { id: '2026-04-25', date: '2026-04-25', name: 'عيد تحرير سيناء', eid: false },
    { id: '2026-05-01', date: '2026-05-01', name: 'عيد العمال', eid: false },
    { id: '2026-05-26', date: '2026-05-26', name: 'وقفة عرفات', eid: true },
    { id: '2026-05-27', date: '2026-05-27', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2026-05-28', date: '2026-05-28', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2026-05-29', date: '2026-05-29', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2026-05-30', date: '2026-05-30', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2026-06-16', date: '2026-06-16', name: 'رأس السنة الهجرية*', eid: false },
    { id: '2026-06-30', date: '2026-06-30', name: 'ذكرى ثورة 30 يونيو', eid: false },
    { id: '2026-07-23', date: '2026-07-23', name: 'ذكرى ثورة 23 يوليو', eid: false },
    { id: '2026-08-26', date: '2026-08-26', name: 'المولد النبوي الشريف*', eid: false },
    { id: '2026-10-06', date: '2026-10-06', name: 'عيد القوات المسلحة', eid: false },
    { id: '2027-01-07', date: '2027-01-07', name: 'عيد الميلاد المجيد', eid: false },
    { id: '2027-01-25', date: '2027-01-25', name: 'عيد الشرطة وثورة 25 يناير', eid: false },
    { id: '2027-03-09', date: '2027-03-09', name: 'عيد الفطر المبارك', eid: true },
    { id: '2027-03-10', date: '2027-03-10', name: 'عيد الفطر المبارك', eid: true },
    { id: '2027-03-11', date: '2027-03-11', name: 'عيد الفطر المبارك', eid: true },
    { id: '2027-04-25', date: '2027-04-25', name: 'عيد تحرير سيناء', eid: false },
    { id: '2027-05-01', date: '2027-05-01', name: 'عيد العمال', eid: false },
    { id: '2027-05-03', date: '2027-05-03', name: 'شم النسيم', eid: false },
    { id: '2027-05-15', date: '2027-05-15', name: 'وقفة عرفات', eid: true },
    { id: '2027-05-16', date: '2027-05-16', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2027-05-17', date: '2027-05-17', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2027-05-18', date: '2027-05-18', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2027-05-19', date: '2027-05-19', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2027-06-06', date: '2027-06-06', name: 'رأس السنة الهجرية*', eid: false },
    { id: '2027-06-30', date: '2027-06-30', name: 'ذكرى ثورة 30 يونيو', eid: false },
    { id: '2027-07-23', date: '2027-07-23', name: 'ذكرى ثورة 23 يوليو', eid: false },
    { id: '2027-08-15', date: '2027-08-15', name: 'المولد النبوي الشريف*', eid: false },
    { id: '2027-10-06', date: '2027-10-06', name: 'عيد القوات المسلحة', eid: false },
    { id: '2028-01-07', date: '2028-01-07', name: 'عيد الميلاد المجيد', eid: false },
    { id: '2028-01-25', date: '2028-01-25', name: 'عيد الشرطة وثورة 25 يناير', eid: false },
    { id: '2028-02-27', date: '2028-02-27', name: 'عيد الفطر المبارك', eid: true },
    { id: '2028-02-28', date: '2028-02-28', name: 'عيد الفطر المبارك', eid: true },
    { id: '2028-02-29', date: '2028-02-29', name: 'عيد الفطر المبارك', eid: true },
    { id: '2028-04-17', date: '2028-04-17', name: 'شم النسيم', eid: false },
    { id: '2028-04-25', date: '2028-04-25', name: 'عيد تحرير سيناء', eid: false },
    { id: '2028-05-01', date: '2028-05-01', name: 'عيد العمال', eid: false },
    { id: '2028-05-04', date: '2028-05-04', name: 'وقفة عرفات', eid: true },
    { id: '2028-05-05', date: '2028-05-05', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2028-05-06', date: '2028-05-06', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2028-05-07', date: '2028-05-07', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2028-05-08', date: '2028-05-08', name: 'عيد الأضحى المبارك', eid: true },
    { id: '2028-05-25', date: '2028-05-25', name: 'رأس السنة الهجرية*', eid: false },
    { id: '2028-06-30', date: '2028-06-30', name: 'ذكرى ثورة 30 يونيو', eid: false },
    { id: '2028-07-23', date: '2028-07-23', name: 'ذكرى ثورة 23 يوليو', eid: false },
    { id: '2028-08-03', date: '2028-08-03', name: 'المولد النبوي الشريف*', eid: false },
    { id: '2028-10-06', date: '2028-10-06', name: 'عيد القوات المسلحة', eid: false }
  ];

  // الخميس اللي بعد تاريخ (لو اليوم نفسه خميس يبقى الخميس اللي بعده بأسبوع)
  function nextThursday(dateStr) {
    var ms = parseIso(dateStr);
    if (ms === null) return null;
    var dow = new Date(ms).getUTCDay(); // 0 الأحد ... 4 الخميس
    var delta = (4 - dow + 7) % 7;
    if (delta === 0) delta = 7;
    var d = new Date(ms + delta * 86400000);
    return isoOf(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  }

  // حالة عطلة حسب اختيار الفني: eid | actual | moved | off
  function holidayStatus(h, overrides) {
    if (h.eid) return 'eid';
    var o = overrides && overrides[h.id];
    return (o === 'moved' || o === 'off') ? o : 'actual';
  }

  function holidayEffectiveDate(h, overrides) {
    var st = holidayStatus(h, overrides);
    if (st === 'off') return null;
    if (st === 'moved') return nextThursday(h.date);
    return h.date;
  }

  // العطلات الواقعة فعليًا في يوم معين (بعد الترحيل/الإلغاء)
  function holidaysOnDate(dateStr, overrides) {
    var out = [];
    HOLIDAYS.forEach(function (h) {
      var eff = holidayEffectiveDate(h, overrides);
      if (eff === dateStr) {
        out.push({ id: h.id, date: h.date, name: h.name, eid: h.eid, status: holidayStatus(h, overrides), effective: eff, thu: nextThursday(h.date) });
      }
    });
    return out;
  }

  // عطلات أصلها في اليوم ده لكن مرحلة أو ملغية (عشان الفني يقدر يرجعها من نفس اليوم)
  function holidaysOriginOnDate(dateStr, overrides) {
    var out = [];
    HOLIDAYS.forEach(function (h) {
      if (h.date !== dateStr || h.eid) return;
      var st = holidayStatus(h, overrides);
      if (st === 'moved' || st === 'off') {
        out.push({ id: h.id, date: h.date, name: h.name, eid: h.eid, status: st, effective: holidayEffectiveDate(h, overrides), thu: nextThursday(h.date) });
      }
    });
    return out;
  }

  return { TYPES: TYPES, EFFECTS: EFFECTS, KEYS: KEYS, CREWS: CREWS, MONTHS_AR: MONTHS_AR, computeBalances: computeBalances, warnings: warnings, fmt: fmt, crewShift: crewShift, periodRange: periodRange, periodOfDate: periodOfDate, monthlyReport: monthlyReport, reportText: reportText, HOLIDAYS: HOLIDAYS, nextThursday: nextThursday, holidayStatus: holidayStatus, holidayEffectiveDate: holidayEffectiveDate, holidaysOnDate: holidaysOnDate, holidaysOriginOnDate: holidaysOriginOnDate };
});
