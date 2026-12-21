<script lang="ts" setup>
import { ref } from 'vue'

import { HttpGet, HttpPost, Upload, Notify, Download, HttpCancel } from '@/bridge'
import { APP_TITLE, APP_VERSION, sleep, message, confirm, prompt, picker, alert } from '@/utils'

import { icons, type IconName } from '@/components/Icon/icons'

const code = ref(`
const appName = '${APP_TITLE}'
const appVersion = '${APP_VERSION}'
`)

const kv = ref({
  appTitle: APP_TITLE,
  appVersion: APP_VERSION,
  count: '1',
})

const handleUpdateMessage = async () => {
  const { id } = message.info('Loading', 5_000)
  await sleep(1000)
  message.update(id, 'success', 'success')
  await sleep(1000)
  message.destroy(id)
}

const handleShowSinglePicker = async () => {
  try {
    const res = await picker.single(
      'Single',
      [
        {
          label: 'ONE',
          value: 'one',
          description: 'The first option',
          onSelect: ({ value, option, options, selected }) => {
            console.log(value, option, options, selected)
          },
        },
        {
          label: 'TWO',
          value: 'two',
          onSelect: ({ value, option, options, selected }) => {
            console.log(value, option, options, selected)
          },
        },
        {
          label: 'THREE',
          value: 'three',
          description: 'The third option',
          onSelect: ({ value, option, options, selected }) => {
            console.log(value, option, options, selected)
          },
        },
      ],
      ['one'],
    )
    console.log(res)
  } catch (error: any) {
    message.info(error)
  }
}

const handleShowMultiPicker = async () => {
  try {
    const res = await picker.multi(
      'Multi',
      [
        {
          label: 'ONE',
          value: 'one',
          description: 'The first option',
          background: 'red',
          onSelect: ({ value, option, options, selected }) => {
            console.log(value, option, options, selected)
          },
        },
        {
          label: 'TWO',
          value: 'two',
          background: 'blue',
          onSelect: ({ value, option, options, selected }) => {
            console.log(value, option, options, selected)
          },
        },
        {
          label: 'THREE',
          value: 'three',
          description: 'The third option',
          background: 'green',
          onSelect: ({ value, option, options, selected }) => {
            console.log(value, option, options, selected)
          },
        },
      ],
      ['one', 'three'],
    )
    console.log(res)
  } catch (error: any) {
    message.info(error)
  }
}

const handleShowConfirm = async () => {
  try {
    const res = await confirm('Title', 'Message\nline1\nline3')
    console.log(res)
  } catch (error: any) {
    message.info(error)
  }
}

const handleShowPrompt = async () => {
  try {
    const res = await prompt('Title', 10 /* 'initialValue' */, {
      max: 100,
      min: 20,
      placeholder: 'placeholder',
    })
    console.log(res)
  } catch (error: any) {
    message.info(error)
  }
}

const handleShowAlert = async () => {
  await alert('Title', 'message')
}
const handleGetText = async () => {
  const res = await HttpGet('http://127.0.0.1:8080/text', { 'Content-Type': 'application/json' })
  console.log(res)
  alert('Result', JSON.stringify(res.headers, null, 2) + '\n' + res.body)
}

const handleGetJson = async () => {
  const res = await HttpGet('http://127.0.0.1:8080/json')
  console.log(res)
  alert('Result', JSON.stringify(res.headers, null, 2) + '\n' + JSON.stringify(res.body, null, 2))
}

const handlePostJSON = async () => {
  const res = await HttpPost(
    'http://127.0.0.1:8080/json',
    { Authorization: 'bearer', 'Content-Type': 'application/json' },
    { username: 'admin' },
  )
  console.log(res)
  alert('Result', JSON.stringify(res.headers, null, 2) + '\n' + JSON.stringify(res.body, null, 2))
}

const handlePostFORM = async () => {
  const res = await HttpPost(
    'http://127.0.0.1:8080/form',
    { Authorization: 'bearer', 'Content-Type': 'application/x-www-form-urlencoded' },
    { username: 'admin' },
  )
  console.log(res)
  alert('Result', JSON.stringify(res.headers, null, 2) + '\n' + JSON.stringify(res.body, null, 2))
}

const handleUpload = async () => {
  const res = await Upload('http://127.0.0.1:8080/upload', 'data/user.yaml', {
    Authorization: 'bearer token',
  })
  console.log(res)
  alert('Result', JSON.stringify(res.headers, null, 2) + '\n' + JSON.stringify(res.body, null, 2))
}

const handleRequestWithCancel = async () => {
  message.info('loading...', 3000, () => {
    console.log('Cancel request')
    HttpCancel('cancel-download')
  })
  // const { status, body, headers } = await HttpGet(
  //   'https://php.com',
  //   {},
  //   {
  //     CancelId: 'cancel-download'
  //   }
  // )
  const { status, body, headers } = await Download(
    'https://php.com',
    'data/.cache/a.html',
    {},
    undefined,
    {
      CancelId: 'cancel-download',
    },
  )
  console.log(status, body, headers)
}

const handleNotify = () => {
  Notify('Notification', 'test')
}

const profiles = ref<string[]>([])
const onProfileChange = (ids: string[], profiles: unknown[]) => {
  console.log('profile change', ids, profiles)
}

const onProfileSubmit = (ids: string[], profiles: unknown[]) => {
  console.log('profile submit', ids, profiles)
}

const subscribes = ref<string[]>([])
const onSubscribeChange = (ids: string[], subscribes: unknown[]) => {
  console.log('subscribe change', ids, subscribes)
}

const onSubscribeSubmit = (ids: string[], subscribes: unknown[]) => {
  console.log('subscribe submit', ids, subscribes)
}

const rulesets = ref<string[]>([])
const onRulesetChange = (ids: string[], rulesets: unknown[]) => {
  console.log('ruleset change', ids, rulesets)
}

const onRulesetSubmit = (ids: string[], rulesets: unknown[]) => {
  console.log('ruleset submit', ids, rulesets)
}

const plugins = ref<string[]>([])
const onPluginChange = (ids: string[], plugins: unknown[]) => {
  console.log('plugin change', ids, plugins)
}

const onPluginSubmit = (ids: string[], plugins: unknown[]) => {
  console.log('plugin submit', ids, plugins)
}

const scheduledTasks = ref<string[]>([])
const onScheduledTaskChange = (ids: string[], scheduledTasks: unknown[]) => {
  console.log('scheduled task change', ids, scheduledTasks)
}

const onScheduledTaskSubmit = (ids: string[], scheduledTasks: unknown[]) => {
  console.log('scheduled task submit', ids, scheduledTasks)
}
</script>

<template>
  <h2>Icons</h2>
  <div class="icons">
    <Icon
      v-for="icon in Object.keys(icons)"
      :key="icon"
      v-tips.fast="icon"
      :icon="icon as IconName"
      :size="32"
      class="icon"
    />
  </div>

  <h2>CodeEditor</h2>
  <CodeEditor v-model="code" lang="javascript" editable />

  <h2>CodeViewer</h2>
  <CodeViewer :model-value="code" lang="js" />

  <h2>Components</h2>
  <div>
    <KeyValueEditor v-model="kv" />
  </div>
  <div class="flex flex-col">
    <ResourceSelect
      v-model="profiles"
      type="profile"
      :cols="3"
      :min="1"
      :max="3"
      title="profiles.select"
      @change="onProfileChange"
      @submit="onProfileSubmit"
    >
      <template #default="{ open, selected }">
        {{ selected }}
        <Button @click="open"> {{ $t('profiles.select') }} </Button>
      </template>
    </ResourceSelect>
    <ResourceSelect
      v-model="subscribes"
      type="subscription"
      :cols="3"
      :min="1"
      :max="3"
      @change="onSubscribeChange"
      @submit="onSubscribeSubmit"
    >
      <template #default="{ open, selected }">
        {{ selected }}
        <Button @click="open"> {{ $t('profiles.select') }} </Button>
      </template>
    </ResourceSelect>
    <ResourceSelect
      v-model="rulesets"
      type="ruleset"
      :cols="3"
      :min="1"
      :max="3"
      @change="onRulesetChange"
      @submit="onRulesetSubmit"
    >
      <template #default="{ open, selected }">
        {{ selected }}
        <Button @click="open"> {{ $t('rulesets.select') }} </Button>
      </template>
    </ResourceSelect>
    <ResourceSelect
      v-model="plugins"
      type="plugin"
      :cols="3"
      :min="1"
      :max="3"
      @change="onPluginChange"
      @submit="onPluginSubmit"
    >
      <template #default="{ open, selected }">
        {{ selected }}
        <Button @click="open"> {{ $t('plugins.select') }} </Button>
      </template>
    </ResourceSelect>
    <ResourceSelect
      v-model="scheduledTasks"
      type="scheduledtask"
      :cols="3"
      :min="1"
      :max="3"
      @change="onScheduledTaskChange"
      @submit="onScheduledTaskSubmit"
    >
      <template #default="{ open, selected }">
        {{ selected }}
        <Button @click="open"> {{ $t('scheduledtasks.select') }} </Button>
      </template>
    </ResourceSelect>
  </div>
  <div>
    <Tag color="red">red</Tag>
    <Tag color="cyan">cyan</Tag>
    <Tag color="green">green</Tag>
    <Tag color="orange">orange</Tag>
    <Tag color="gold">gold</Tag>
    <Tag color="blue">blue</Tag>
    <Tag color="purple" :bordered="false">purple</Tag>
  </div>

  <h2>message & picker & confirm & prompt</h2>
  <div>
    <Button icon="messageInfo" @click="message.info('info', 1_000)"> Info </Button>
    <Button icon="messageWarn" @click="message.warn('warn', 1_000)"> Warn </Button>
    <Button icon="messageError" @click="message.error('error', 1_000)"> Error </Button>
    <Button icon="messageSuccess" @click="message.success('success', 1_000)"> Success </Button>
    <Button @click="handleUpdateMessage">Update Me</Button>
  </div>
  <div>
    <Button @click="handleShowSinglePicker">Single Picker</Button>
    <Button @click="handleShowMultiPicker">Multi Picker</Button>
    <Button @click="handleShowConfirm">Confirm</Button>
    <Button @click="handleShowPrompt">Prompt</Button>
    <Button @click="handleShowAlert">Alert</Button>
  </div>

  <h2>HTTP</h2>
  <div>
    <Button @click="handleGetText">HttpGet Text</Button>
    <Button @click="handleGetJson">HttpGet Json</Button>
    <Button @click="handlePostJSON">HttpPost JSON</Button>
    <Button @click="handlePostFORM">HttpPost FORM</Button>
    <Button @click="handleUpload">Upload</Button>
    <Button @click="handleRequestWithCancel">Cancel</Button>
  </div>

  <h2>Notify</h2>
  <div>
    <Button @click="handleNotify()">Success</Button>
    <Button @click="handleNotify()">Error</Button>
    <Button @click="handleNotify()">Normal</Button>
  </div>
</template>

<style lang="less" scoped>
.icons {
  .icon {
    margin: 2px;
    background: var(--card-bg);
  }
}

.drag {
  .drag-item {
    display: inline-block;
    margin: 2px;
    padding: 4px;
    background: var(--card-bg);
  }
}
</style>
