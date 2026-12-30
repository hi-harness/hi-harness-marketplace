export default {
  manifest: {
    id: 'demo-clock',
    kind: 'extension',
    contractVersion: 1,
    version: '1.2.3',
    implementation: 'implemented',
    name: 'Runtime clock',
    description: 'Show the time on the connected Runtime in UTC.',
    localization: {
      defaultLocale: 'en',
      translations: {
        'zh-CN': { name: '运行时时钟', description: '以协调世界时显示所连接服务的时间。' },
      },
    },
    capabilities: ['http:register'],
  },
  async create(context) {
    context.http.register({
      method: 'GET',
      path: '/status',
      async handle() {
        return { body: { now: Date.now() } }
      },
    })
  },
}
