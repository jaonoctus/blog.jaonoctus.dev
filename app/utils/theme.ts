export type Theme = 'dark' | 'light'

export const THEME_STORAGE_KEY = 'theme'

export const THEME_COLORS: Record<Theme, string> = {
  dark: '#000000',
  light: '#ffffff'
}

export const themeInitScript = `(function(){var t;try{t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}if(t!=='light')t='dark';var d=document,c=${JSON.stringify(THEME_COLORS)}[t];d.documentElement.classList.add(t);function m(){var e=d.querySelector('meta[name="theme-color"]');if(e)e.setAttribute('content',c);return !!e}if(!m()){var o=new MutationObserver(function(){if(m())o.disconnect()});o.observe(d.documentElement,{childList:true,subtree:true});d.addEventListener('DOMContentLoaded',function(){o.disconnect()})}})()`
