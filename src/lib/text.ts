// Past papers write angles as "<PYU" and "x < y" in plain text. A browser reads those as tags and hides the rest of
// the question, so a "<" that does not start a real tag is shown as text. Spreadsheet cell names left in by the
// question source ("gift+B10s") are removed.
const TAG = /<(?!\/?(?:b|i|u|em|strong|sup|sub|br|p|span|small|div|font|a|img|table|tbody|thead|tr|td|th|ol|ul|li|center|hr|h\d|s|strike|m[a-z]+|semantics|annotation)\b|!--)/gi
export const fixText = (html: string) => html.replace(/<(?=[A-Z]{3}\b)/g, '∠').replace(TAG, '&lt;').replace(/\+?\bB\d{1,2}(?=[a-z])/g, '')
