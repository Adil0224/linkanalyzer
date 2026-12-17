const suspiciousTlds = new Set(['zip', 'mov', 'click', 'top', 'work', 'country', 'gq', 'tk'])
const shorteners = new Set(['bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'cutt.ly', 'rb.gy', 'ow.ly'])
const secretParameterNames = new Set([
  'password', 'passwd', 'pwd', 'token', 'accesstoken', 'refreshtoken', 'authtoken',
  'secret', 'clientsecret', 'apisecret', 'apikey', 'accesskey', 'authorization',
  'auth', 'credential', 'credentials', 'sessionid', 'sessiontoken',
])
const redirectParameterNames = new Set(['url', 'next', 'redirect', 'continue', 'return', 'returnto'])

function getRawHostname(value) {
  const authority = value.replace(/^[a-z][a-z\d+.-]*:\/\//i, '').split(/[/?#]/, 1)[0]
  const withoutCredentials = authority.slice(authority.lastIndexOf('@') + 1)
  if (withoutCredentials.startsWith('[')) return withoutCredentials.slice(1, withoutCredentials.indexOf(']'))
  return withoutCredentials.replace(/:\d+$/, '')
}

export function getRegistrableDomain(hostname, publicSuffixes = []) {
  const labels = hostname.toLowerCase().replace(/\.$/, '').split('.').filter(Boolean)
  if (labels.length < 2) return hostname
  const suffixSet = new Set(publicSuffixes.map(suffix => suffix.toLowerCase()))
  let suffixLength = 1
  for (let size = 1; size < labels.length; size += 1) {
    if (suffixSet.has(labels.slice(-size).join('.'))) suffixLength = size
  }
  return labels.slice(-(suffixLength + 1)).join('.')
}

export function levenshteinDistance(left, right) {
  const a = [...left.toLowerCase()]
  const b = [...right.toLowerCase()]
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i]
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
    previous = current
  }
  return previous[b.length]
}

function isMixedScriptLabel(label) {
  return /[a-z]/i.test(label) && /[\u0400-\u052f]/u.test(label)
}

function checkSecretParameters(url) {
  const matches = [...url.searchParams.keys()].filter(name => secretParameterNames.has(name.toLowerCase().replace(/[-_]/g, '')))
  return {
    flag: matches.length > 0,
    detail: matches.length
      ? `Имена параметров похожи на секреты: ${[...new Set(matches)].join(', ')}. Значения параметров не отображаются.`
      : 'Параметры с типичными именами токенов и паролей не найдены.',
  }
}

function inspectRedirect(url, referenceData, depth) {
  for (const [name, value] of url.searchParams.entries()) {
    if (!redirectParameterNames.has(name.toLowerCase().replace(/[-_]/g, '')) || !value.trim()) continue
    try {
      const candidate = value.startsWith('//') ? `${url.protocol}${value}` : value
      if (!/^https?:\/\//i.test(candidate)) {
        return { flag: true, detail: `Параметр «${name}» содержит вложенный относительный адрес. Он не открывается браузером; проверьте логику перехода.` }
      }
      const nested = new URL(candidate)
      if (!['http:', 'https:'].includes(nested.protocol)) continue
      const external = nested.hostname.toLowerCase() !== url.hostname.toLowerCase()
      const nestedAnalysis = depth < 2 ? analyzeUrl(candidate, referenceData, depth + 1) : null
      const nestedSignals = nestedAnalysis?.valid ? nestedAnalysis.rules.filter(rule => rule.flag).map(rule => rule.title) : []
      return {
        flag: true,
        detail: `Параметр «${name}» содержит вложенный адрес ${nested.hostname}${external ? ' на другом хосте' : ''}. ${nestedSignals.length ? `Во вложенной ссылке найдены признаки: ${nestedSignals.join(', ')}.` : 'Во вложенной ссылке явных сигналов не найдено.'} Переходы не выполняются.`,
      }
    } catch {
      return { flag: true, detail: `Параметр «${name}» похож на адрес перенаправления, но его не удалось разобрать.` }
    }
  }
  return { flag: false, detail: 'Параметры перенаправления с вложенным адресом не найдены.' }
}

export function analyzeUrl(input, referenceData = {}, depth = 0) {
  const value = String(input ?? '').trim()
  if (!value) return { valid: false, error: 'Вставьте ссылку, чтобы начать проверку.' }
  if (/^[a-z][a-z\d+.-]*:/i.test(value) && !/^https?:\/\//i.test(value)) {
    return { valid: false, error: 'Поддерживаются только ссылки http и https.' }
  }

  let url
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
  } catch {
    return { valid: false, error: 'Не удалось разобрать адрес. Проверьте его и попробуйте снова.' }
  }
  if (!['http:', 'https:'].includes(url.protocol)) return { valid: false, error: 'Поддерживаются только ссылки http и https.' }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, '')
  if (!hostname || (!hostname.includes('.') && hostname !== 'localhost')) {
    return { valid: false, error: 'Укажите полный домен, например example.com.' }
  }

  const rawHostname = getRawHostname(value).toLowerCase()
  const asciiHost = url.hostname.toLowerCase()
  const suffixes = referenceData.publicSuffixes ?? []
  const protectedDomains = referenceData.protectedDomains ?? []
  const registrableDomain = getRegistrableDomain(asciiHost, suffixes)
  const labels = rawHostname.split('.').filter(Boolean)
  const mixedLabel = labels.find(isMixedScriptLabel)
  const rules = []
  const add = (flag, title, detail) => rules.push({ id: title.toLowerCase().replace(/[^a-zа-я0-9]+/gi, '-'), flag, title, detail })

  add(url.protocol !== 'https:', 'Соединение без HTTPS', url.protocol === 'https:' ? 'Указан защищённый протокол HTTPS.' : 'Данные передаются без шифрования. Не вводите пароли на такой странице.')
  add(Boolean(url.username || url.password), 'Данные перед @', url.username || url.password ? 'Всё перед символом @ — данные пользователя, а не домен. Это может маскировать настоящий адрес.' : 'Данных пользователя перед символом @ нет.')
  add(asciiHost.split('.').length > 4, 'Длинная цепочка поддоменов', asciiHost.split('.').length > 4 ? `В hostname ${asciiHost.split('.').length} частей. Проверьте основной домен: ${registrableDomain}.` : `Основной домен по таблице зон: ${registrableDomain}.`)
  add(/[\u0400-\u052f\uff10-\uff19]/u.test(rawHostname), 'Похожие Unicode-символы', /[\u0400-\u052f\uff10-\uff19]/u.test(rawHostname) ? 'В адресе есть кириллические или полноширинные символы. Сверьте написание посимвольно.' : 'Кириллические и полноширинные символы не обнаружены.')
  add(Boolean(mixedLabel), 'Смешение алфавитов', mixedLabel ? `В метке «${mixedLabel}» смешаны латиница и кириллица.` : 'Латиница и кириллица в одной метке не смешаны.')
  add(asciiHost.split('.').some(part => part.startsWith('xn--')), 'Punycode', asciiHost.includes('xn--') ? `Unicode-домен преобразован в ASCII-форму ${asciiHost}. Проверьте символы исходного адреса.` : 'Метки hostname с Punycode-префиксом xn-- не найдены.')

  const tld = hostname.split('.').at(-1)
  add(suspiciousTlds.has(tld), 'Необычная доменная зона', suspiciousTlds.has(tld) ? `Зона .${tld} входит в учебный список зон, требующих дополнительной проверки.` : 'Зона не входит в короткий учебный список необычных зон.')
  add(shorteners.has(hostname), 'Сервис коротких ссылок', shorteners.has(hostname) ? 'Короткая ссылка скрывает конечный адрес. Не переходите по ней, если не доверяете отправителю.' : 'Известный сервис коротких ссылок не обнаружен.')
  add(Boolean(url.port && !['80', '443'].includes(url.port)), 'Нестандартный порт', url.port && !['80', '443'].includes(url.port) ? `Порт :${url.port} отличается от стандартного.` : 'Нестандартный порт не указан.')
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(':')
  add(isIp, 'IP-адрес вместо домена', isIp ? 'Адрес ведёт напрямую на IP. Проверьте, ожидаем ли такой формат.' : 'В адресе указано доменное имя.')
  const executable = /\.(?:exe|apk|dmg|scr|bat|cmd)(?:$|\/)/i.test(url.pathname)
  add(executable, 'Исполняемый файл', executable ? 'Путь похож на загрузку исполняемого файла. Не скачивайте его из незнакомого источника.' : 'Путь не выглядит как исполняемый файл.')

  const redirect = inspectRedirect(url, referenceData, depth)
  add(redirect.flag, 'Вложенный адрес перенаправления', redirect.detail)
  const secretParameters = checkSecretParameters(url)
  add(secretParameters.flag, 'Параметры с секретоподобными именами', secretParameters.detail)

  const nearDomain = protectedDomains
    .map(domain => ({ domain, distance: levenshteinDistance(registrableDomain, domain) }))
    .filter(item => item.distance > 0 && item.distance <= 2 && Math.min(registrableDomain.length, item.domain.length) >= 6)
    .sort((left, right) => left.distance - right.distance)[0]
  add(Boolean(nearDomain), 'Похожесть на учебный защищённый домен', nearDomain ? `Домен ${registrableDomain} похож на вымышленный учебный адрес ${nearDomain.domain} (расстояние ${nearDomain.distance}).` : 'Близкий вариант вымышленного защищённого домена не найден.')

  const risks = rules.filter(rule => rule.flag).length
  return { valid: true, url, hostname, asciiHost, registrableDomain, rules, risks, verdict: risks === 0 ? 'clear' : risks < 3 ? 'caution' : 'danger' }
}

export function validateHttpUrl(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol)
  } catch {
    return false
  }
}
