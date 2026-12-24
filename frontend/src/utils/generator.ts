import { parse } from 'yaml'

import { ReadFile, WriteFile } from '@/bridge'
import { BuiltInOutbound, CoreConfigFilePath } from '@/constant/kernel'
import { ProxyGroup, RuleType } from '@/enums/kernel'
import { useSubscribesStore, useRulesetsStore, usePluginsStore } from '@/stores'
import { deepClone, APP_TITLE, deepAssign, stringifyNoFolding } from '@/utils'

export const generateRule = (
  rule: App.Profile['rulesConfig'][0],
  proxyGruoups?: App.Profile['proxyGroupsConfig'],
) => {
  const {
    type,
    payload,
    proxy,
    'no-resolve': noResolve,
    'ruleset-type': rulesetType,
    'ruleset-name': rulesetName,
  } = rule
  let ruleStr: string = type
  let proxyStr = proxy
  if (type !== RuleType.Match) {
    if (type === RuleType.RuleSet) {
      if (rulesetType === 'file') {
        const rulesetsStore = useRulesetsStore()
        const ruleset = rulesetsStore.getRulesetById(payload)
        if (ruleset) {
          ruleStr += ',' + ruleset.name
        }
      } else if (rulesetType === 'http') {
        ruleStr += ',' + rulesetName
      } else if (rulesetType === 'inline') {
        ruleStr += ',' + rulesetName
      }
    } else if (type === RuleType.Logic) {
      ruleStr = payload
    } else {
      ruleStr += ',' + payload
    }
  }

  if (proxyGruoups) {
    const group = proxyGruoups.find((v) => v.id === proxy)
    if (group) {
      proxyStr = group.name
    }
  }

  ruleStr += ',' + proxyStr

  const supportNoResolve = (
    [
      RuleType.Geoip,
      RuleType.IpCidr,
      RuleType.IpCidr6,
      RuleType.SCRIPT,
      RuleType.RuleSet,
      RuleType.IpAsn,
    ] as App.RuleType[]
  ).includes(type)

  if (noResolve && supportNoResolve) {
    ruleStr += ',no-resolve'
  }
  return ruleStr
}

type ProxiesType = { type: string; name: string }

export const generateProxies = async (groups: App.Profile['proxyGroupsConfig']) => {
  const subscribesStore = useSubscribesStore()

  const subIDsMap = new Set(
    groups.reduce(
      (p, c) => [
        ...p,
        ...c.proxies.filter(({ type }) => type !== 'Built-In').map(({ type }) => type),
      ],
      [] as string[],
    ),
  )

  const proxyMap: Record<string, ProxiesType[]> = {}

  for (const subID of subIDsMap) {
    const sub = subscribesStore.getSubscribeById(subID)
    if (sub) {
      try {
        const subStr = await ReadFile(sub.path)
        const { proxies = [] } = parse(subStr)
        proxyMap[sub.id] = proxies
      } catch (error) {
        console.log(error)
      }
    }
  }

  const proxies = groups.reduce((p, c) => [...p, ...c.proxies], [] as ProxiesType[])

  const proxiesList: any = []

  proxies.forEach(({ type, name }) => {
    if (proxyMap[type]) {
      const proxy = proxyMap[type].find((v) => v.name === name)
      if (proxy) {
        const isExist = proxiesList.find((v: any) => v.name === proxy.name)
        !isExist && proxiesList.push(proxy)
        // TODO: Handle proxy with the same name
        // No processing required, can be implemented using proxy prefixes
      }
    }
  })

  return proxiesList
}

export const generateProxyGroup = (
  proxyGruoup: App.Profile['proxyGroupsConfig'][0],
  groups: App.Profile['proxyGroupsConfig'],
) => {
  const {
    type,
    name,
    url,
    proxies,
    use,
    interval,
    strategy,
    tolerance,
    lazy,
    'disable-udp': disableUDP,
    filter,
    'exclude-filter': ExcludeFilter,
    hidden,
    icon,
  } = proxyGruoup

  const group: any = { name, type, filter, 'exclude-filter': ExcludeFilter, hidden, icon }

  if (use.length !== 0) {
    group.use = use
  }

  if (proxies.length !== 0) {
    group.proxies = proxies.map((v) => {
      if (BuiltInOutbound.includes(v.id)) {
        return v.name
      }
      const group = groups.find((vv) => vv.id === v.id)
      if (group) {
        return group.name
      }
      return v.name
    })
  }

  if (type === ProxyGroup.Select) {
    Object.assign(group, {
      'disable-udp': disableUDP,
    })
  } else if (type === ProxyGroup.UrlTest) {
    Object.assign(group, {
      url,
      interval,
      tolerance,
      lazy,
      'disable-udp': disableUDP,
    })
  } else if (type === ProxyGroup.Fallback) {
    Object.assign(group, {
      url,
      interval,
      lazy,
      'disable-udp': disableUDP,
    })
  } else if (type === ProxyGroup.LoadBalance) {
    Object.assign(group, {
      url,
      interval,
      lazy,
      'disable-udp': disableUDP,
      strategy,
    })
  }

  return group
}

export const generateProxyProviders = async (groups: App.Profile['proxyGroupsConfig']) => {
  const providers: Record<string, any> = {}
  const subs = new Set<string>()
  groups.forEach((group) => {
    group.use.forEach((use) => subs.add(use))
  })
  const subscribesStore = useSubscribesStore()
  subs.forEach((id) => {
    const sub = subscribesStore.getSubscribeById(id)
    if (sub) {
      providers[sub.id] = {
        type: 'file',
        path: sub.path.replace('data/', '../'),
      }
    }
  })

  return providers
}

const generateRuleProviders = async (
  dns: App.Profile['dnsConfig'],
  rules: App.Profile['rulesConfig'],
  proxyGruoups: App.Profile['proxyGroupsConfig'],
) => {
  const rulesetsStore = useRulesetsStore()
  const providers: Record<string, any> = {}

  function appendLocalProvider(name: string) {
    const ruleset = rulesetsStore.getRulesetById(name) || rulesetsStore.getRulesetByName(name)
    if (ruleset) {
      providers[ruleset.name] = {
        type: 'file',
        behavior: ruleset.behavior,
        path: ruleset.path.replace('data/', '../'),
        format: ruleset.format,
      }
    }
  }

  rules
    .filter((rule) => rule.type === 'RULE-SET' && rule.enable)
    .forEach((rule) => {
      if (rule['ruleset-type'] === 'file') {
        appendLocalProvider(rule.payload)
      } else if (rule['ruleset-type'] === 'http') {
        const group = proxyGruoups.find((v) => v.id === rule['ruleset-proxy'])
        providers[rule['ruleset-name']] = {
          type: 'http',
          url: rule.payload,
          behavior: rule['ruleset-behavior'],
          format: rule['ruleset-format'],
          proxy: group?.name || 'DIRECT',
          interval: rule['ruleset-interval'],
        }
      } else if (rule['ruleset-type'] === 'inline') {
        providers[rule['ruleset-name']] = {
          type: 'inline',
          behavior: rule['ruleset-behavior'],
          payload: parse(rule['payload']),
        }
      }
    })

  const l1 = dns['fake-ip-filter'].flatMap((v) => (v.startsWith('rule-set:') ? v.substring(9) : []))
  const l2 = Object.keys(dns['nameserver-policy']).flatMap((key) =>
    key.startsWith('rule-set:') ? key.substring(9).split(',') : [],
  )

  l1.concat(l2).forEach((name) => appendLocalProvider(name))

  return providers
}

export const generateConfig = async (originalProfile: App.Profile) => {
  const profile = deepClone(originalProfile)

  const config: Record<string, any> = {
    ...profile.generalConfig,
    ...profile.advancedConfig,
    tun: {
      ...profile.tunConfig,
      'route-address': profile.tunConfig['route-address'].length
        ? profile.tunConfig['route-address']
        : undefined,
      'route-exclude-address': profile.tunConfig['route-exclude-address'].length
        ? profile.tunConfig['route-exclude-address']
        : undefined,
      'loopback-address': profile.tunConfig['loopback-address'].length
        ? profile.tunConfig['loopback-address']
        : undefined,
      'dns-mode': profile.tunConfig['dns-mode'] || undefined,
    },
    dns: profile.dnsConfig,
    sniffer: profile.sniffer,
    hosts: {},
  }

  // step 1
  if (!config.dns.listen) {
    delete config.dns.listen
  }

  if (config.dns['default-nameserver'].length === 0) {
    delete config.dns['default-nameserver']
  }

  if (config.dns['nameserver'].length === 0) {
    delete config.dns['nameserver']
  }

  Object.entries<string>(config.dns['hosts']).forEach(([key, value]) => {
    const _value = value.split(',')
    config.hosts[key] = _value.length === 1 ? _value[0] : _value
  })
  delete config.dns['hosts']

  if (config.dns['fallback'].length === 0) {
    delete config.dns['fallback']
    delete config.dns['fallback-filter']
  }

  if (config.dns['direct-nameserver'].length === 0) {
    delete config.dns['direct-nameserver']
  }

  if (config.dns['proxy-server-nameserver'].length === 0) {
    delete config.dns['proxy-server-nameserver']
  }

  Object.entries(config.dns['nameserver-policy']).forEach(([key, value]: any) => {
    const _value = value.split(',')
    config.dns['nameserver-policy'][key] = _value.length === 1 ? _value[0] : _value
  })

  config['proxy-providers'] = await generateProxyProviders(profile.proxyGroupsConfig)

  config['rule-providers'] = await generateRuleProviders(
    profile.dnsConfig,
    profile.rulesConfig,
    profile.proxyGroupsConfig,
  )

  if (config.sniffer.sniff.HTTP.enable) {
    delete config.sniffer.sniff.HTTP.enable
  } else {
    delete config.sniffer.sniff.HTTP
  }
  if (config.sniffer.sniff.TLS.enable) {
    delete config.sniffer.sniff.TLS.enable
  } else {
    delete config.sniffer.sniff.TLS
  }
  if (config.sniffer.sniff.QUIC.enable) {
    delete config.sniffer.sniff.QUIC.enable
  } else {
    delete config.sniffer.sniff.QUIC
  }

  config['proxies'] = await generateProxies(profile.proxyGroupsConfig)

  config['proxy-groups'] = profile.proxyGroupsConfig.map((proxyGruoup) =>
    generateProxyGroup(proxyGruoup, profile.proxyGroupsConfig),
  )

  const global = config['proxy-groups'].find((v: Recordable) => v.name === 'GLOBAL')
  if (global) {
    const groups = config['proxy-groups'].map((v: Recordable) => v.name)
    global.proxies.sort((a: string, b: string) => groups.indexOf(a) - groups.indexOf(b))
  }

  config['rules'] = profile.rulesConfig
    .filter(({ type, enable }) => {
      if (type === RuleType.InsertionPoint || !enable) {
        return false
      }
      return (
        profile.advancedConfig['geodata-mode'] ||
        !([RuleType.Geosite, RuleType.Geoip] as App.RuleType[]).includes(type)
      )
    })
    .map((rule) => generateRule(rule, profile.proxyGroupsConfig))

  // step 2
  const pluginsStore = usePluginsStore()
  const _config = await pluginsStore.onGenerateTrigger(config, originalProfile)

  // step 3
  const { priority, config: mixin } = originalProfile.mixinConfig
  if (priority === 'mixin') {
    deepAssign(_config, parse(mixin))
  } else if (priority === 'gui') {
    deepAssign(_config, deepAssign(parse(mixin), _config))
  }

  // step 4
  const fn = new window.AsyncFunction(
    'config',
    `${originalProfile.scriptConfig.code}; return await onGenerate(config)`,
  )
  let result
  try {
    result = await fn(_config)
  } catch (error: any) {
    throw error.message || error
  }

  if (typeof result !== 'object') {
    throw 'Wrong result'
  }

  return result
}

export const generateConfigFile = async (
  profile: App.Profile,
  beforeWrite: (config: any) => Promise<any>,
) => {
  const header = `# DO NOT EDIT - Generated by ${APP_TITLE}\n`

  const _config = await generateConfig(profile)
  const config = await beforeWrite(_config)

  await WriteFile(CoreConfigFilePath, header + stringifyNoFolding(config))
}
