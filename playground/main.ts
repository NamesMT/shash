import * as api from '../src/index'

const list = document.createElement('ul')
for (const [name, value] of Object.entries(api)) {
  const item = document.createElement('li')
  item.textContent = `${name} (${typeof value})`
  list.append(item)
}
document.querySelector('#app')!.append(list)
