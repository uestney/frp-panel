export function createAndDownloadFile(fileName: string, content: string) {
  const aTag = document.createElement('a')
  const blob = new Blob([content])
  aTag.download = fileName
  aTag.href = URL.createObjectURL(blob)
  aTag.click()
  URL.revokeObjectURL(aTag.href)
}
