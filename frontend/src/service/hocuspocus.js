import { HocuspocusProvider } from '@hocuspocus/provider'
import { tokenService } from './token/tokenService.js'

const CLASS_ID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

function getHocuspocusUrl() {
  const configuredUrl = import.meta.env.VITE_HOCUSPOCUS_URL
  if (!configuredUrl) {
    throw new Error('VITE_HOCUSPOCUS_URL is not configured.')
  }

  let url
  try {
    url = new URL(configuredUrl)
  } catch {
    throw new Error('VITE_HOCUSPOCUS_URL must be a valid WebSocket URL.')
  }

  if (url.protocol !== 'ws:' && url.protocol !== 'wss:') {
    throw new Error('VITE_HOCUSPOCUS_URL must use ws:// or wss://.')
  }
  if (window.location.protocol === 'https:' && url.protocol !== 'wss:') {
    throw new Error('Secure pages must connect to Hocuspocus using wss://.')
  }

  return url.toString()
}

async function getUserAccessToken() {
  const accessToken = tokenService.getAccess()
  if (!accessToken) {
    throw new Error('You must be signed in to connect to a class document.')
  }

  return accessToken
}

export function getClassDocumentName(classId) {
  if (typeof classId !== 'string' || !CLASS_ID_PATTERN.test(classId)) {
    throw new Error('A valid class UUID is required to connect to its document.')
  }

  return `class:${classId}`
}

export function createClassHocuspocusProvider(classId, {
  onStatus,
  onSynced,
  onAuthenticated,
  onAuthenticationFailed,
  onDisconnect,
  onClose,
} = {}) {
  const providerOptions = {
    url: getHocuspocusUrl(),
    name: getClassDocumentName(classId),
    token: getUserAccessToken,
  }
  const callbacks = {
    onStatus,
    onSynced,
    onAuthenticated,
    onAuthenticationFailed,
    onDisconnect,
    onClose,
  }

  Object.entries(callbacks).forEach(([name, callback]) => {
    if (typeof callback === 'function') providerOptions[name] = callback
  })

  return new HocuspocusProvider(providerOptions)
}