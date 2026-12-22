// In the existing doPost, immediately after parsing the JSON, call
// if (d && (d.event === 'wall828.published' || d.event === 'wall828.check')) return json(wall828Mail(d));
function wall828Mail(d) {
  const verifier = '0622129f89e65400b608a76a1cde4a0c5f7112874c9862244d880a88490b38c2';
  if (typeof d.token !== 'string' || !/^[a-f0-9]{64}$/.test(d.token)) return {ok:false};
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, d.token)
    .map(function(b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
  if (digest !== verifier || d.wall !== '828' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(d.id)) return {ok:false};
  if (d.event === 'wall828.check') return {ok:MailApp.getRemainingDailyQuota() > 0, channel:'wall828', state:'check'};
  const when = new Date(d.when);
  if (d.event !== 'wall828.published' || !Number.isFinite(when.getTime())) return {ok:false};
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return {ok:false, state:'retry'};
  try {
    const props = PropertiesService.getScriptProperties();
    const key = 'wall828.mail.' + d.id;
    const previous = props.getProperty(key);
    if (previous === 'sent') return {ok:true, channel:'wall828', state:'sent'};
    if (previous === 'reserved') return {ok:false, channel:'wall828', state:'uncertain'};
    if (MailApp.getRemainingDailyQuota() < 1) return {ok:false, state:'retry'};
    const hour = Utilities.formatDate(when, 'America/Argentina/Buenos_Aires', 'dd/MM/yyyy HH:mm');
    props.setProperty(key, 'reserved');
    try {
      MailApp.sendEmail({to:'pablocieslik@gmail.com', name:'UnderTango Club',
        subject:'Ø 360 · Hay un mensaje nuevo en la pared 828',
        body:'Se publicó un mensaje en la pared 828 el ' + hour + ' (hora argentina).\n\n' +
          'Podés leerlo en https://www.undertangoclub.com/360?sala=828&lang=es\n\n' +
          'La publicación queda pendiente de revisión para confirmar la primera participación auténtica.'});
      props.setProperty(key, 'sent');
      return {ok:true, channel:'wall828', state:'sent'};
    } catch (err) {
      // MailApp has no delivery receipt after an exception. Leave the reservation for manual review.
      return {ok:false, channel:'wall828', state:'uncertain'};
    }
  } finally {
    lock.releaseLock();
  }
}
