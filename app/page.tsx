import Nav from '@/components/Nav'
import Hero from '@/components/Hero'
import ProductGrid from '@/components/ProductGrid'
import ComparisonTable from '@/components/ComparisonTable'
import HighlightsBento from '@/components/HighlightsBento'
import Models from '@/components/Models'
import FaqSection from '@/components/FaqSection'
import WaitlistSection from '@/components/WaitlistSection'
import Footer from '@/components/Footer'

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <hr className="section-div" />
        <ProductGrid />
        <hr className="section-div" />
        <ComparisonTable />
        <hr className="section-div" />
        <HighlightsBento />
        <hr className="section-div" />
        <Models />
        <hr className="section-div" />
        <FaqSection />
        <hr className="section-div" />
        <WaitlistSection />
      </main>
      <Footer />
    </>
  )
}
