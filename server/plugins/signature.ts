const SIGNATURE = String.raw`<!--
    ____   _                              _
   / __ \ (_) __ _  ___  _ __   ___   ___| |_ _   _ ___
  / / _${'`'} || |/ _${'`'} |/ _ \| '_ \ / _ \ / __| __| | | / __|
 | | (_| || | (_| | (_) | | | | (_) | (__| |_| |_| \__ \
  \ \__,_|/ |\__,_|\___/|_| |_|\___/ \___|\__|\__,_|___/
   \____/__/
-->`

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', (response) => {
    if (typeof response.body !== 'string') return
    response.body = response.body.replace(/^<!DOCTYPE html>/i, doctype => `${doctype}\n${SIGNATURE}\n`)
  })
})
