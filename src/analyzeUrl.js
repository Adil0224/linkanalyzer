const suspiciousTlds = new Set(['zip', 'mov', 'click', 'top', 'work', 'country', 'gq', 'tk'])
const shorteners = new Set(['bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'cutt.ly', 'rb.gy', 'ow.ly'])
const confusables = /[а-яА-ЯёЁіІїЇєЄӏ０-９]/u
const secretParameterNames = new Set([
  'password', 'passwd', 'pwd', 'token', 'accesstoken', 'refreshtoken', 'authtoken',
  'secret', 'clientsecret', 'apisecret', 'apikey', 'accesskey', 'authorization',
  'auth', 'credential', 'credentials', 'sessionid', 'sessiontoken',
])

function checkSecretParameters(url) {
  const names = [...url.searchParams.keys()]
  const matches = names.filter(name => secretParameterNames.has(name.toLowerCase().replace(/[-_]/g, '')))
  return {
    flag: matches.length > 0,
    detail: matches.length > 0
      ? `Имена параметров похожи на секреты: ${[...new Set(matches)].join(', ')}. Не публикуйте такую ссылку; её значения на экран не выводятся.`
      : 'Параметры с типичными именами токенов и паролей не найдены.',
  }
}

export function analyzeUrl(input) {
  const value = input.trim()
  if (!value) return { valid: false, error: 'Вставьте ссылку, чтобы начать проверку.' }
  let url
  try { url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`) }
  catch { return { valid: false, error: 'Не удалось разобрать адрес. Проверьте его и попробуйте снова.' } }
  if (!['http:', 'https:'].includes(url.protocol)) return { valid: false, error: 'Поддерживаются только ссылки http и https.' }
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '')
  if (!hostname || !hostname.includes('.') && hostname !== 'localhost') return { valid: false, error: 'Укажите полный домен, например example.com.' }
  const rules = []
  const add = (flag, title, detail) => rules.push({ flag, title, detail })
  add(url.protocol !== 'https:', 'Соединение без HTTPS', url.protocol === 'https:' ? 'Передача данных защищена HTTPS.' : 'Данные передаются без шифрования. Не вводите пароли на такой странице.')
  add(Boolean(url.username || url.password), 'Данные перед @', (url.username || url.password) ? 'Всё перед символом @ — имя пользователя, а не часть домена. Это может маскировать настоящий адрес.' : 'Символа @ с данными пользователя в адресе нет.')
  add(hostname.split('.').length > 4, 'Длинная цепочка поддоменов', hostname.split('.').length > 4 ? `В адресе ${hostname.split('.').length} частей. Внимательно проверьте основной домен.` : 'Цепочка поддоменов выглядит обычно.')
  add(confusables.test(hostname), 'Похожие Unicode-символы', confusables.test(hostname) ? 'Домен содержит кириллицу, полноширинные цифры или похожие буквы. Сверьте написание посимвольно.' : 'Подозрительных похожих Unicode-символов не найдено.')
  const asciiHost = url.hostname
  add(asciiHost.startsWith('xn--') || asciiHost.split('.').some(part => part.startsWith('xn--')), 'Punycode и похожие буквы', asciiHost.includes('xn--') ? `Браузер преобразовал Unicode-домен в ${asciiHost}. В нём могут скрываться буквы, похожие на латиницу.` : 'Домен не использует Punycode-кодировку.')
  const tld = hostname.split('.').at(-1)
  add(suspiciousTlds.has(tld), 'Необычная доменная зона', suspiciousTlds.has(tld) ? `Зона .${tld} часто используется в неожиданной форме. Это сигнал проверить источник ссылки.` : 'Доменная зона не входит в короткий список необычных зон.')
  add(shorteners.has(hostname), 'Сервис коротких ссылок', shorteners.has(hostname) ? 'Конечный адрес скрыт. Не переходите по ссылке, если не доверяете отправителю.' : 'Известный сервис сокращения ссылок не обнаружен.')
  add(Boolean(url.port && !['80', '443'].includes(url.port)), 'Нестандартный порт', url.port && !['80', '443'].includes(url.port) ? `Порт :${url.port} отличается от стандартного.` : 'Используется стандартный порт или порт не указан.')
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)
  add(isIp, 'IP-адрес вместо домена', isIp ? 'Адрес ведёт напрямую на IP. Убедитесь, что такой формат ожидаем.' : 'В адресе указано доменное имя.')
  const executable = /\.(?:exe|apk|dmg|scr|bat|cmd)(?:$|\/)/i.test(url.pathname)
  add(executable, 'Исполняемый файл', executable ? 'Путь похож на загрузку исполняемого файла. Не скачивайте его из незнакомого источника.' : 'Путь не выглядит как исполняемый файл.')
  const secretParameters = checkSecretParameters(url)
  add(secretParameters.flag, 'Параметры с секретоподобными именами', secretParameters.detail)
  const risks = rules.filter(rule => rule.flag).length
  return { valid: true, url, hostname, asciiHost, rules, risks, verdict: risks === 0 ? 'clear' : risks < 3 ? 'caution' : 'danger' }
}
