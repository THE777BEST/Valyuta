import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'

const API_URL = 'https://cbu.uz/uz/arkhiv-kursov-valyut/json/'
const OMMABOP_VALYUTALAR = ['USD', 'EUR', 'RUB', 'GBP', 'JPY']
const THEME_KEY = 'valuta-theme'
const RATES_CACHE_KEY = 'valuta-rates-cache-v1'
const MAX_AMOUNT = 1000000000000

const sonFormat = new Intl.NumberFormat('uz-UZ', { maximumFractionDigits: 2 })
const summaFormat = new Intl.NumberFormat('uz-UZ', { maximumFractionDigits: 0 })

const UZS = {
  Ccy: 'UZS',
  CcyNm_UZ: "O'zbekiston so`mi",
  Rate: '1',
  Date: '',
}

const CURRENCY_TO_COUNTRY_CODE = {
  UZS: 'UZ',
  AED: 'AE',
  AFN: 'AF',
  AMD: 'AM',
  ARS: 'AR',
  AUD: 'AU',
  AZN: 'AZ',
  BDT: 'BD',
  BGN: 'BG',
  BHD: 'BH',
  BND: 'BN',
  BRL: 'BR',
  BYN: 'BY',
  CAD: 'CA',
  CHF: 'CH',
  CNY: 'CN',
  CUP: 'CU',
  CZK: 'CZ',
  DKK: 'DK',
  DZD: 'DZ',
  EGP: 'EG',
  EUR: 'EU',
  GBP: 'GB',
  GEL: 'GE',
  HKD: 'HK',
  HUF: 'HU',
  IDR: 'ID',
  ILS: 'IL',
  INR: 'IN',
  IQD: 'IQ',
  IRR: 'IR',
  ISK: 'IS',
  JOD: 'JO',
  JPY: 'JP',
  KGS: 'KG',
  KHR: 'KH',
  KRW: 'KR',
  KWD: 'KW',
  KZT: 'KZ',
  LAK: 'LA',
  LBP: 'LB',
  LYD: 'LY',
  MAD: 'MA',
  MDL: 'MD',
  MMK: 'MM',
  MNT: 'MN',
  MXN: 'MX',
  MYR: 'MY',
  NOK: 'NO',
  NZD: 'NZ',
  OMR: 'OM',
  PHP: 'PH',
  PKR: 'PK',
  PLN: 'PL',
  QAR: 'QA',
  RON: 'RO',
  RSD: 'RS',
  RUB: 'RU',
  SAR: 'SA',
  SDG: 'SD',
  SEK: 'SE',
  SGD: 'SG',
  SYP: 'SY',
  THB: 'TH',
  TJS: 'TJ',
  TMT: 'TM',
  TND: 'TN',
  TRY: 'TR',
  UAH: 'UA',
  USD: 'US',
  UYU: 'UY',
  VES: 'VE',
  VND: 'VN',
  YER: 'YE',
  ZAR: 'ZA',
}

function getCountryCode(ccy) {
  return CURRENCY_TO_COUNTRY_CODE[ccy] || ''
}

function getFlagEmoji(ccy) {
  const countryCode = getCountryCode(ccy).toUpperCase()
  if (!/^[A-Z]{2}$/u.test(countryCode)) return ''

  return String.fromCodePoint(
    ...countryCode
      .split('')
      .map((char) => 127397 + char.charCodeAt(0)),
  )
}

function FlagIcon({ ccy }) {
  const flagEmoji = getFlagEmoji(ccy)
  if (flagEmoji) {
    return (
      <span className="currency-flag" aria-hidden="true">
        {flagEmoji}
      </span>
    )
  }

  return (
    <span className="currency-flag-fallback" aria-hidden="true">
      {ccy}
    </span>
  )
}

function loadCachedRates() {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(RATES_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed?.data) || parsed.data.length === 0) return null
    return parsed
  } catch {
    return null
  }
}

function saveCachedRates(data) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(
      RATES_CACHE_KEY,
      JSON.stringify({
        savedAt: new Date().toISOString(),
        data,
      }),
    )
  } catch {
    // Storage can be unavailable in restricted browsing contexts.
  }
}

function CurrencyDropdown({
  label,
  items,
  value,
  onChange,
  disabled = false,
}) {
  const [qidiruv, setQidiruv] = useState('')

  const filteredItems = useMemo(() => {
    const query = qidiruv.trim().toLowerCase()  
    if (!query) return items

    return items.filter(
      (item) =>
        item.Ccy.toLowerCase().includes(query) ||
        item.CcyNm_UZ.toLowerCase().includes(query),
    )
  }, [items, qidiruv])

  return (
    <div className="field currency-field">
      <span>{label}</span>
      <input
        type="text"
        className="currency-search"
        placeholder="Kod yoki nom bo`yicha qidirish..."
        value={qidiruv}
        onChange={(event) => setQidiruv(event.target.value)}
        disabled={disabled}
      />

      <div
        className={`currency-listbox${disabled ? ' is-disabled' : ''}`}
        role="listbox"
      >
        {filteredItems.length === 0 && (
          <p className="currency-empty">Qidiruv bo`yicha valyuta topilmadi.</p>
        )}

        {filteredItems.map((item) => {
          const selected = item.Ccy === value
          return (
            <button
              key={item.Ccy}
              type="button"
              className={`currency-option${selected ? ' is-selected' : ''}`}
              role="option"
              aria-selected={selected}
              onClick={() => onChange(item.Ccy)}
              disabled={disabled}
            >
              <FlagIcon ccy={item.Ccy} />
              <span className="currency-option-text">
                <strong>{item.Ccy}</strong>
                <small>{item.CcyNm_UZ}</small>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function parseDate(value) {
  if (!value) return null
  const parts = value.split('.')
  if (parts.length !== 3) return null
  const [day, month, year] = parts
  const parsed = new Date(`${year}-${month}-${day}`)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function formatDate(value) {
  const parsed = parseDate(value)
  if (!parsed) return value || '-'
  return new Intl.DateTimeFormat('uz-UZ', { dateStyle: 'long' }).format(parsed)
}

function parseNumber(value) {
  if (!value) return NaN
  return Number(value.replace(',', '.').replace(/\s+/g, ''))
}

function App() {
  const [valyutalar, setValyutalar] = useState([])
  const [boshlangichValyuta, setBoshlangichValyuta] = useState('UZS')
  const [yakuniyValyuta, setYakuniyValyuta] = useState('USD')
  const [sum, setSum] = useState('')
  const [natija, setNatija] = useState(null)
  const [loading, setLoading] = useState(false)
  const [xatolik, setXatolik] = useState('')
  const [ogohlantirish, setOgohlantirish] = useState('')
  const [formaXatoligi, setFormaXatoligi] = useState('')
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light'
    const savedTheme = window.localStorage.getItem(THEME_KEY)
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  })

  const tanlanganValyutalarniSyncQilish = useCallback((data) => {
    setBoshlangichValyuta((prev) => {
      if (prev === 'UZS' || data.some((item) => item.Ccy === prev)) return prev
      return 'UZS'
    })

    setYakuniyValyuta((prev) => {
      if (prev === 'UZS' || data.some((item) => item.Ccy === prev)) return prev
      if (data.some((item) => item.Ccy === 'USD')) return 'USD'
      return data[0].Ccy
    })
  }, [])

  const cachedKurslarniQollash = useCallback(
    (warning = '') => {
      const cached = loadCachedRates()
      if (!cached?.data?.length) return false

      setValyutalar(cached.data)
      tanlanganValyutalarniSyncQilish(cached.data)
      setXatolik('')
      setOgohlantirish(warning)
      return true
    },
    [tanlanganValyutalarniSyncQilish],
  )

  const valyutalarniYuklash = useCallback(
    async (signal) => {
      setLoading(true)
      setXatolik('')

      const isOnline =
        typeof navigator === 'undefined' ? true : navigator.onLine
      if (!isOnline) {
        const cacheBor = cachedKurslarniQollash(
          "Internet mavjud emas. Oxirgi saqlangan kurslar ishlatildi.",
        )
        if (!cacheBor) {
          setXatolik("Internet mavjud emas va saqlangan kurslar topilmadi")
          setOgohlantirish('')
        }
        setLoading(false)
        return
      }

      try {
        const response = await fetch(API_URL, { signal })
        if (!response.ok) {
          throw new Error(`Server xatosi (${response.status})`)
        }

        const data = await response.json()
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('Valyuta malumotlari topilmadi')
        }

        setValyutalar(data)
        tanlanganValyutalarniSyncQilish(data)
        saveCachedRates(data)
        setOgohlantirish('')
      } catch (error) {
        if (error.name === 'AbortError') return

        const cacheBor = cachedKurslarniQollash(
          "Internet bilan muammo. Oxirgi saqlangan kurslar ishlatildi.",
        )
        if (!cacheBor) {
          setXatolik(error.message || "Malumotni olib bo'lmadi")
          setOgohlantirish('')
        }
      } finally {
        if (!signal || !signal.aborted) {
          setLoading(false)
        }
      }
    },
    [cachedKurslarniQollash, tanlanganValyutalarniSyncQilish],
  )

  useEffect(() => {
    cachedKurslarniQollash('')
  }, [cachedKurslarniQollash])

  useEffect(() => {
    const controller = new AbortController()
    valyutalarniYuklash(controller.signal)
    return () => controller.abort()
  }, [valyutalarniYuklash])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    const onOnline = () => {
      valyutalarniYuklash()
    }

    const onOffline = () => {
      const cacheBor = cachedKurslarniQollash(
        "Internet uzildi. Oxirgi saqlangan kurslar bilan ishlanmoqda.",
      )
      if (!cacheBor) {
        setXatolik("Internet uzildi va saqlangan kurslar topilmadi")
        setOgohlantirish('')
      }
    }

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [cachedKurslarniQollash, valyutalarniYuklash])

  useEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.setAttribute('data-theme', theme)
    window.localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  const barchaValyutalar = useMemo(() => {
    const asosiySana = valyutalar[0]?.Date || ''
    return [{ ...UZS, Date: asosiySana }, ...valyutalar]
  }, [valyutalar])

  const valyutaMap = useMemo(
    () => new Map(barchaValyutalar.map((item) => [item.Ccy, item])),
    [barchaValyutalar],
  )

  const boshlangichItem = useMemo(
    () => valyutaMap.get(boshlangichValyuta),
    [valyutaMap, boshlangichValyuta],
  )

  const yakuniyItem = useMemo(
    () => valyutaMap.get(yakuniyValyuta),
    [valyutaMap, yakuniyValyuta],
  )

  const getUzsRate = useCallback(
    (ccy) => {
      const item = valyutaMap.get(ccy)
      if (!item) return NaN
      const rate = parseNumber(item.Rate)
      return Number.isFinite(rate) && rate > 0 ? rate : NaN
    },
    [valyutaMap],
  )

  const ommaboplar = useMemo(
    () => valyutalar.filter((item) => OMMABOP_VALYUTALAR.includes(item.Ccy)),
    [valyutalar],
  )

  const jonliKurs = useMemo(() => {
    const fromRate = getUzsRate(boshlangichValyuta)
    const toRate = getUzsRate(yakuniyValyuta)
    if (!Number.isFinite(fromRate) || !Number.isFinite(toRate)) return null
    return fromRate / toRate
  }, [boshlangichValyuta, yakuniyValyuta, getUzsRate])

  useEffect(() => {
    setFormaXatoligi('')

    if (!sum.trim()) {
      setNatija(null)
      return
    }

    if (!boshlangichItem || !yakuniyItem) {
      setFormaXatoligi('Valyuta tanlang')
      setNatija(null)
      return
    }

    const summa = parseNumber(sum.trim())
    if (!Number.isFinite(summa)) {
      setFormaXatoligi('Faqat raqam kiriting')
      setNatija(null)
      return
    }

    if (summa <= 0) {
      setFormaXatoligi("Iltimos, 0 dan katta miqdor kiriting")
      setNatija(null)
      return
    }

    if (summa > MAX_AMOUNT) {
      setFormaXatoligi(
        `Miqdor juda katta. Maksimal: ${summaFormat.format(MAX_AMOUNT)}`,
      )
      setNatija(null)
      return
    }

    const fromRate = getUzsRate(boshlangichValyuta)
    const toRate = getUzsRate(yakuniyValyuta)
    if (!Number.isFinite(fromRate) || !Number.isFinite(toRate)) {
      setFormaXatoligi('Kurs qiymati mavjud emas yoki noto`g`ri')
      setNatija(null)
      return
    }

    const summaUzsda = summa * fromRate
    const konvertatsiya = summaUzsda / toRate
    const kurs = fromRate / toRate
    setNatija({
      from: boshlangichItem.Ccy,
      fromName: boshlangichItem.CcyNm_UZ,
      to: yakuniyItem.Ccy,
      toName: yakuniyItem.CcyNm_UZ,
      date: yakuniyItem.Date || boshlangichItem.Date,
      kurs,
      sum: summa,
      value: konvertatsiya,
    })
  }, [
    sum,
    boshlangichItem,
    yakuniyItem,
    getUzsRate,
    boshlangichValyuta,
    yakuniyValyuta,
  ])

  const almashtirish = () => {
    setBoshlangichValyuta(yakuniyValyuta)
    setYakuniyValyuta(boshlangichValyuta)
  }

  const mavzuniAlmashtirish = () => {
    setTheme((oldTheme) => (oldTheme === 'dark' ? 'light' : 'dark'))
  }

  return (
    <main className="page">
      <section className="card">
        <header className="hero">
          <div className="hero-top">
            <p className="eyebrow">Valuta Toolkit</p>
            <button
              type="button"
              className="theme-toggle"
              onClick={mavzuniAlmashtirish}
              aria-label={
                theme === 'dark'
                  ? 'Yorug rejimga otish'
                  : 'Qorongi rejimga otish'
              }
              title={
                theme === 'dark'
                  ? 'Yorug rejimga otish'
                  : 'Qorongi rejimga otish'
              }
            >
              {theme === 'dark' ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="4.2" />
                  <path d="M12 2.2V5.2" />
                  <path d="M12 18.8V21.8" />
                  <path d="M2.2 12H5.2" />
                  <path d="M18.8 12H21.8" />
                  <path d="M4.9 4.9L7.1 7.1" />
                  <path d="M16.9 16.9L19.1 19.1" />
                  <path d="M4.9 19.1L7.1 16.9" />
                  <path d="M16.9 7.1L19.1 4.9" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M21 14.2A9 9 0 1111.1 3a7.1 7.1 0 009.9 11.2z" />
                </svg>
              )}
            </button>
          </div>
          <h1>Valyuta konvertori</h1>
          <p className="subtitle">
            O'zbekiston Markaziy banki kurslari asosida istalgan valyutalar
            orasida tez hisoblang.
          </p>
        </header>

        <section className="converter">
          <label className="field">
            <span>Miqdor</span>
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="Masalan: 100000"
              value={sum}
              onChange={(event) => setSum(event.target.value)}
            />
          </label>

          <div className="currency-picks">
            <CurrencyDropdown
              label="Qaysi valyutadan"
              items={barchaValyutalar}
              value={boshlangichValyuta}
              onChange={setBoshlangichValyuta}
              disabled={loading || barchaValyutalar.length === 0}
            />

            <CurrencyDropdown
              label="Qaysi valyutaga"
              items={barchaValyutalar}
              value={yakuniyValyuta}
              onChange={setYakuniyValyuta}
              disabled={loading || barchaValyutalar.length === 0}
            />
          </div>

          <div className="actions">
            <button
              type="button"
              className="swap"
              onClick={almashtirish}
              disabled={loading || barchaValyutalar.length === 0}
            >
              Valyutalarni almashtirish
            </button>

            <button
              type="button"
              className="ghost icon-button"
              onClick={() => valyutalarniYuklash()}
              disabled={loading}
              aria-label="Kurslarni yangilash"
              title="Kurslarni yangilash"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 12a8 8 0 10-2.3 5.7" />
                <path d="M20 5v7h-7" />
              </svg>
            </button>
          </div>

          {loading && <p className="status">Kurslar yangilanmoqda...</p>}
          {xatolik && <p className="status error">{xatolik}</p>}
          {ogohlantirish && <p className="status warn">{ogohlantirish}</p>}
          {formaXatoligi && <p className="status error">{formaXatoligi}</p>}
        </section>

        {jonliKurs && (
          <div className="rate-note">
            1 {boshlangichValyuta} = {sonFormat.format(jonliKurs)}{' '}
            {yakuniyValyuta}
          </div>
        )}

        {natija && (
          <article className="result">
            <h2>Natija</h2>
            <div className="result-highlight">
              <span className="result-from">
                {sonFormat.format(natija.sum)} {natija.from}
              </span>
              <span className="result-equals">=</span>
              <strong className="result-to">
                {sonFormat.format(natija.value)} {natija.to}
              </strong>
            </div>
            <p className="meta">
              Kurs: 1 {natija.from} = {sonFormat.format(natija.kurs)} {natija.to}{' '}
              | Sana: {formatDate(natija.date)}
            </p>
            <p className="meta">
              {natija.fromName} {'->'} {natija.toName}
            </p>
          </article>
        )}
      </section>

      <section className="quick-rates">
        <h2>Ommabop kurslar</h2>
        <div className="grid">
          {ommaboplar.map((item) => (
            <article key={item.Ccy} className="tile">
              <h3>{item.Ccy}</h3>
              <p>{item.CcyNm_UZ}</p>
              <strong>{summaFormat.format(Number(item.Rate))} so`m</strong>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

export default App
