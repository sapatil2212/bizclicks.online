import { decrypt } from '@/lib/whatsapp/encryption'
import { downloadMedia, getMediaUrl } from '@/lib/whatsapp/meta-api'
import { createRawHandler, logger, systemDb, ValidationError } from '@/server/kernel'

/**
 * A chat attachment from Meta, fetched with the workspace's own WhatsApp
 * connection (so every member who can read the inbox sees it, not only the
 * person who connected the number).
 */
export const GET = createRawHandler({
  operation: 'whatsapp.media',
  auth: 'tenant',
  async handle({ request, ctx }) {
    const mediaId = decodeURIComponent(request.nextUrl.pathname.split('/').pop() ?? '')
    if (!/^[\w-]{1,128}$/.test(mediaId)) throw new ValidationError('Media ID is required')

    // systemDb justification: read by the caller's own tenantId.
    const config = await systemDb.whatsappConfig.findUnique({ where: { tenantId: ctx!.tenantId }, select: { accessToken: true } })
    if (!config) return Response.json({ error: 'WhatsApp not configured' }, { status: 400 })

    try {
      const accessToken = decrypt(config.accessToken)
      const info = await getMediaUrl({ mediaId, accessToken })
      const { buffer, contentType } = await downloadMedia({ downloadUrl: info.url, accessToken })
      return new Response(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type': contentType || info.mimeType || 'application/octet-stream',
          'Cache-Control': 'private, max-age=86400',
        },
      })
    } catch (error) {
      logger.error('whatsapp media fetch failed', { err: error })
      return Response.json({ error: 'Failed to fetch media' }, { status: 500 })
    }
  },
})
