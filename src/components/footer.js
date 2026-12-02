import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import Footer1 from './ui/footer-section-1'

let root

export function footerHtml() {
  return '<div id="site-footer"></div>'
}

export function unmountFooter() {
  root?.unmount()
  root = null
}

export function mountFooter() {
  root = createRoot(document.querySelector('#site-footer'))
  root.render(createElement(Footer1))
}
