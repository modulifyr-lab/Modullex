import Nav from '@/components/Nav'
import Hero from '@/components/Hero'
import ProductGrid from '@/components/ProductGrid'
import Models from '@/components/Models'
import WaitlistSection from '@/components/WaitlistSection'
import Footer from '@/components/Footer'

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <hr className="section-div" id="products" />
        <ProductGrid />
        <hr className="section-div" />
        <Models />
        <hr className="section-div" />
        <WaitlistSection />
        <hr className="section-div" />
      </main>
      <Footer />
    </>
  )
}
