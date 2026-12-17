import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeUrl } from '../src/analyzeUrl.js'

function flagged(result, title) {
  return result.rules.find(rule => rule.title === title)?.flag ?? false
}

test('принимает обычный HTTPS-адрес без сигналов риска', () => {
  const result = analyzeUrl('https://example.com/path')
  assert.equal(result.valid, true)
  assert.equal(result.url.protocol, 'https:')
  assert.equal(result.verdict, 'clear')
})

test('отклоняет javascript-схему', () => {
  const result = analyzeUrl('javascript:alert(1)')
  assert.equal(result.valid, false)
  assert.match(result.error, /http и https/i)
})

test('отмечает учетные данные перед символом @', () => {
  const result = analyzeUrl('https://trusted.example@evil.example/')
  assert.equal(result.valid, true)
  assert.equal(flagged(result, 'Данные перед @'), true)
  assert.equal(result.hostname, 'evil.example')
})

test('отмечает смешение кириллицы и латиницы в домене', () => {
  const result = analyzeUrl('https://раypal.example')
  assert.equal(result.valid, true)
  assert.equal(flagged(result, 'Смешение алфавитов'), true)
})

test('отмечает Punycode-домен', () => {
  const result = analyzeUrl('https://xn--80ak6aa92e.com')
  assert.equal(result.valid, true)
  assert.equal(flagged(result, 'Punycode'), true)
})

test('отмечает вложенный redirect-параметр', () => {
  const nested = encodeURIComponent('https://evil.example/login')
  const result = analyzeUrl(`https://example.com/redirect?url=${nested}`)
  assert.equal(result.valid, true)
  assert.equal(flagged(result, 'Вложенный адрес перенаправления'), true)
  assert.match(result.rules.find(rule => rule.title === 'Вложенный адрес перенаправления').detail, /evil\.example/)
})
