export default function LanguageSelector({ lang, setLang, pdfLang, setPdfLang }) {
  return (
    <div className="language-selector">
      <label>User Answer Language:</label>
      <select value={lang} onChange={e => setLang(e.target.value)}>
        <option value="en">English</option>
        <option value="hi">Hindi</option>
        <option value="gu">Gujarati</option>
        <option value="ta">Tamil</option>
        <option value="bn">Bengali</option>
      </select>
    </div>
  );
}
