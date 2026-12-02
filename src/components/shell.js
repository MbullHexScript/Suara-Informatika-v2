import { navbarHtml, mountNavbar } from './navbar.js'
import { footerHtml, mountFooter, unmountFooter } from './footer.js'
export function shell(content, isAdmin = false) {
  unmountFooter()
  document.querySelector('#app').innerHTML = `
    ${navbarHtml(isAdmin)}
    <main id="main">${content}</main>
    ${footerHtml()}
  `
  mountNavbar()
  mountFooter()
}
