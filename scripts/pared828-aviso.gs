// In the existing doPost, immediately after parsing the JSON, call
// if (d && ['wall828.published','wall828.check','milonga.registered','milonga.check','gaia.registered','gaia.check'].includes(d.event)) return json(wall828Mail(d));
function wall828Mail(d) {
  const verifier = '0622129f89e65400b608a76a1cde4a0c5f7112874c9862244d880a88490b38c2';
  if (typeof d.token !== 'string' || !/^[a-f0-9]{64}$/.test(d.token)) return {ok:false};
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, d.token)
    .map(function(b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
  const gaia = d.event === 'gaia.registered' || d.event === 'gaia.check';
  const invitation = gaia || d.event === 'milonga.registered' || d.event === 'milonga.check';
  if (!invitation && (typeof d.wall !== 'string' || !/^[1-8]{3,4}$/.test(d.wall))) return {ok:false};
  if (invitation && !d.event.endsWith('.check') && (!Number.isSafeInteger(d.number) || d.number < 1)) return {ok:false};
  if (digest !== verifier || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(d.id)) return {ok:false};
  if (d.event === 'wall828.check' || d.event === 'milonga.check' || d.event === 'gaia.check') return {ok:MailApp.getRemainingDailyQuota() > 0, channel:'wall828', state:'check'};
  const when = new Date(d.when);
  if ((d.event !== 'wall828.published' && d.event !== 'milonga.registered' && d.event !== 'gaia.registered') || !Number.isFinite(when.getTime())) return {ok:false};
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return {ok:false, state:'retry'};
  try {
    const props = PropertiesService.getScriptProperties();
    const key = (invitation ? (gaia ? 'gaia.mail.' : 'milonga.mail.') : 'wall828.mail.') + d.id;
    const previous = props.getProperty(key);
    if (previous === 'sent') return {ok:true, channel:'wall828', state:'sent'};
    if (previous === 'reserved') return {ok:false, channel:'wall828', state:'uncertain'};
    if (MailApp.getRemainingDailyQuota() < 1) return {ok:false, state:'retry'};
    const hour = Utilities.formatDate(when, 'America/Argentina/Buenos_Aires', 'dd/MM/yyyy HH:mm');
    props.setProperty(key, 'reserved');
    try {
      MailApp.sendEmail({to:'pablocieslik@gmail.com', name:'UnderTango Club',
        subject:invitation ? (gaia ? 'Gaia 27/12 · Inscrição Nº ' : 'Milonga 27/12 · Inscripción Nº ') + d.number : 'Ø 360 · Hay un mensaje nuevo en la pared ' + d.wall,
        body:invitation ? 'Nº ' + d.number + '\n' + hour + ' ART' + (d.details || '') + '\nhttps://supabase.com/dashboard/project/lqsnrqnmmeyzcnurfpos/editor/' + (gaia ? '40872' : '40868') + '?schema=ut360_invitacion' : hour + ' ART\nhttps://www.undertangoclub.com/360?sala=' + d.wall + '&lang=es'});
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
