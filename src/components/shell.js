import { navbarHtml, mountNavbar } from './navbar.js'
import { footerHtml } from './footer.js'
export function shell(content, isAdmin = false) {
  document.querySelector('#app').innerHTML = `
    ${navbarHtml(isAdmin)}
    <main id="main">${content}</main>
    ${footerHtml()}
  `
  mountNavbar()
}
