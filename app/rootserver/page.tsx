import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import VPSCalculator from "../components/vps/Calculator";
import VPSHeader from "../components/Header";

export default function VServer() {
    return (
        <div className="transition-all">
            <Navbar />
            <VPSHeader productName="Rootserver" />
            <VPSCalculator SOLD_OUT={false} ONLY_SSD={false} NVME={false} />
            <Footer />
        </div>
    );
}