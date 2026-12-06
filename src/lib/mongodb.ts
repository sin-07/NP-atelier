import dns from 'dns'
import { MongoClient, Db } from 'mongodb'

// Configure robust DNS resolution for SRV lookup on Windows/ISP networks
try {
  dns.setDefaultResultOrder?.('ipv4first')
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4'])
} catch {
  // Ignore in environments where setServers is restricted
}

const uri =
  process.env.MONGODB_URI ||
  'mongodb+srv://aniketsingh9322_db_user:4gpjmXrjXmagSnfl@cluster0.fhmihhu.mongodb.net/atelier_db?retryWrites=true&w=majority&appName=Cluster0'

const dbName = process.env.MONGODB_DB || 'atelier_db'

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined
  // eslint-disable-next-line no-var
  var _mongoDbInstance: Db | undefined
}

const clientOptions = {
  maxPoolSize: 10,
  minPoolSize: 2,
  maxIdleTimeMS: 60000,
  serverSelectionTimeoutMS: 4000,
  connectTimeoutMS: 4000,
}

async function resolveSrvWithResolver(hostname: string) {
  const resolver = new dns.promises.Resolver()
  resolver.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4'])
  const [srvRecords, txtRecords] = await Promise.all([
    resolver.resolveSrv(`_mongodb._tcp.${hostname}`),
    resolver.resolveTxt(hostname).catch(() => [] as string[][]),
  ])
  const hosts = srvRecords.map((r) => `${r.name.replace(/\.$/, '')}:${r.port}`)
  const txtQuery = txtRecords.flat().join('&')
  return { hosts, txtQuery }
}

async function resolveSrvWithDoH(hostname: string) {
  const [srvRes, txtRes] = await Promise.all([
    fetch(`https://dns.google/resolve?name=${encodeURIComponent(`_mongodb._tcp.${hostname}`)}&type=SRV`, {
      signal: AbortSignal.timeout(3000),
    }),
    fetch(`https://dns.google/resolve?name=${encodeURIComponent(hostname)}&type=TXT`, {
      signal: AbortSignal.timeout(3000),
    }).catch(() => null),
  ])

  if (!srvRes.ok) {
    throw new Error(`DoH SRV lookup failed: ${srvRes.status}`)
  }

  const srvJson = (await srvRes.json()) as { Answer?: Array<{ data?: string }> }
  const hosts = (srvJson.Answer || [])
    .map((ans) => String(ans.data || '').trim().split(/\s+/))
    .filter((parts) => parts.length >= 4)
    .map((parts) => `${parts[3].replace(/\.$/, '')}:${parts[2]}`)

  let txtQuery = ''
  if (txtRes && txtRes.ok) {
    const txtJson = (await txtRes.json()) as { Answer?: Array<{ data?: string }> }
    txtQuery = (txtJson.Answer || [])
      .map((ans) => String(ans.data || '').replace(/^"|"$/g, '').trim())
      .filter(Boolean)
      .join('&')
  }

  return { hosts, txtQuery }
}

async function buildDirectUriFromSrv(srvUri: string): Promise<string | null> {
  if (!srvUri.startsWith('mongodb+srv://')) return null

  const parsed = new URL(srvUri)
  const hostname = parsed.hostname

  let resolved: { hosts: string[]; txtQuery: string } | null = null
  try {
    resolved = await resolveSrvWithResolver(hostname)
  } catch {
    resolved = await resolveSrvWithDoH(hostname)
  }

  if (!resolved || resolved.hosts.length === 0) return null

  const params = new URLSearchParams()
  if (resolved.txtQuery) {
    const txtParams = new URLSearchParams(resolved.txtQuery)
    txtParams.forEach((value, key) => params.set(key, value))
  }
  parsed.searchParams.forEach((value, key) => params.set(key, value))
  if (!params.has('tls') && !params.has('ssl')) {
    params.set('tls', 'true')
  }

  const auth = parsed.username
    ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ''}@`
    : ''
  const pathname = parsed.pathname || '/'

  return `mongodb://${auth}${resolved.hosts.join(',')}${pathname}?${params.toString()}`
}

async function createClientPromise(): Promise<MongoClient> {
  try {
    dns.setDefaultResultOrder?.('ipv4first')
    dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4'])
  } catch {
    // Ignore if global dns.setServers fails while queries are active
  }

  try {
    const client = new MongoClient(uri, clientOptions)
    return await client.connect()
  } catch (err: any) {
    const isSrvError =
      err?.syscall === 'querySrv' ||
      err?.code === 'ECONNREFUSED' ||
      err?.code === 'ESERVFAIL' ||
      /querySrv/i.test(String(err?.message || ''))

    if (isSrvError && uri.startsWith('mongodb+srv://')) {
      const directUri = await buildDirectUriFromSrv(uri)
      if (directUri) {
        const fallbackClient = new MongoClient(directUri, clientOptions)
        return await fallbackClient.connect()
      }
    }

    throw err
  }
}

export async function getDb(): Promise<Db> {
  if (global._mongoDbInstance) {
    return global._mongoDbInstance
  }

  if (!global._mongoClientPromise) {
    global._mongoClientPromise = createClientPromise().catch((err) => {
      global._mongoClientPromise = undefined
      throw err
    })
  }

  const client = await global._mongoClientPromise
  const db = client.db(dbName)
  global._mongoDbInstance = db
  return db
}

export default getDb
