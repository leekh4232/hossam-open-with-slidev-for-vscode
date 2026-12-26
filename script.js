const buttons = [...document.querySelectorAll('#pick button')]
const shot = document.querySelector('#shot')
for (const b of buttons) b.addEventListener('click', () => {
  const name = b.textContent
  shot.src = `img/${name}.webp`
  shot.alt = `${name} 테마로 만든 월간 매출 보고 슬라이드`
  document.querySelector('#name').textContent = name
  for (const other of buttons) other.setAttribute('aria-pressed', other === b)
})

for (const b of document.querySelectorAll('.copy')) b.addEventListener('click', async () => {
  const code = b.dataset.copy ? document.getElementById(b.dataset.copy) : b.previousElementSibling
  try {
    await navigator.clipboard.writeText(code.textContent)
    b.textContent = '복사됨'
    document.querySelector('#status').textContent = '복사됨'
    setTimeout(() => { b.textContent = '복사' }, 2000)
  } catch { getSelection().selectAllChildren(code) }   // 복사 권한이 없으면 글을 선택해 둠
})
