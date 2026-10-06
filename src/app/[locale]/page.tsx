import {getTranslations} from 'next-intl/server';




import Hero from "@/components/sections/Home/Hero";
import Offers from "@/components/sections/Home/Offers"
import Fleet from "@/components/sections/Home/Fleet"
import CTA from "@/components/common/CTA"
import Footer from "@/components/common/Footer"
import Metrics from "@/components/sections/Home/Metrics"

import CustomerProfileSection from "@/components/CustomerLookup"



export default async function Home() {

    const t = await getTranslations('home_page');

    
  return (
    <>
      <Hero/>
      <Metrics/>
      <Offers/>
      <Fleet/>
      <CTA/>
      <Footer/>
      <CustomerProfileSection/>     
      </>
  );
}
