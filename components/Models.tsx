const MODELS = [
  {
    color: '#F5B52E',
    name: 'One-time Purchase',
    desc: 'Pay once. Own it permanently. No renewal pressure, no subscription traps. For software where the full value is delivered upfront and does not require ongoing infrastructure.',
  },
  {
    color: '#E84530',
    name: 'Subscription',
    desc: 'Monthly or annual billing. For products delivering continuous value — updates, sync, computation, or infrastructure. Priced to reflect the ongoing cost of delivery.',
  },
  {
    color: '#2FB8C8',
    name: 'Freemium',
    desc: 'Core functionality free. Paid tiers unlock capacity, advanced features, or integrations. Designed for adoption-first growth where volume matters before conversion.',
  },
]

export default function Models() {
  return (
    <section className="models">
      <div className="container">
        <div className="section-tag">02 — Revenue Models</div>
        <h2 className="section-title">How Virtual products are sold</h2>

        <div className="model-grid">
          {MODELS.map((m) => (
            <div className="mcard" key={m.name}>
              <div className="mcard-bar" style={{ background: m.color }} />
              <div className="mcard-name">{m.name}</div>
              <p className="mcard-desc">{m.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
