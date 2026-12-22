import { useEffect, useState, useRef } from 'react';
import { CardActiveMo } from '../../components/HomeMTech/CardActiveMo'
import { CardScale } from '../../components/HomeMTech/CardScale'
import { CardScaleDetail } from '../../components/HomeMTech/CardScaleDetail'
import { ModalInputMo } from '../../components/HomeMTech/ModalInputMo'
import { useMo } from '../../store/useMo'
import { useScaleStream } from '../../store/useScaleStream'
import { VARIANT_PRODUCT } from '../../constants'


export default function HomeMTech() {

    // Data timbangan + cycle diproses di backend; halaman ini cuma menampilkan.
    const scale = useScaleStream();

    const keywords = Object.values(VARIANT_PRODUCT);

    const { moNumber, moData, historyData, searchMo } = useMo();
    const [dataDetail, setDataDetail] = useState([]);
    const prevMoNumber = useRef(null);

    // Berat masuk tapi belum ada MO aktif -> minta input nomor MO
    const hasWeight = [scale.GW1, scale.GW2].some(w => parseFloat(w) > 0);
    // Dismiss terikat ke cycle saat itu: cycle baru / berat balik 0 lalu masuk lagi -> modal muncul lagi
    const cycleKey = `${scale.BC1 ?? ''},${scale.BC2 ?? ''}`;
    const [dismissedAt, setDismissedAt] = useState(null);
    const showMoModal = hasWeight && !moNumber && dismissedAt !== cycleKey;

    // Backend selesai kirim transaksi -> refresh history MO (Scale Detail + progress).
    // Juga jalan sekali saat halaman dibuka / MO terisi, supaya data sinkron setelah pindah halaman atau F5.
    useEffect(() => {
        if (moNumber && (scale.status.kapur === 'Selesai' || scale.status.semen === 'Selesai')) searchMo(moNumber);
    }, [scale.status.kapur, scale.status.semen, moNumber]);

    // Bunyi beep berulang selama modal tampil
    // ponytail: browser blok audio sebelum ada klik/tekan di halaman; tambah unlock-on-click kalau operator belum pernah berinteraksi
    useEffect(() => {
        if (!showMoModal) return;
        const ctx = new AudioContext();
        const beep = () => {
            ctx.resume();
            const osc = ctx.createOscillator();
            osc.type = 'square';
            osc.frequency.value = 880;
            osc.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.3);
        };
        beep();
        const timer = setInterval(beep, 1500);
        return () => { clearInterval(timer); ctx.close(); };
    }, [showMoModal]);

    useEffect(() => {
        if (moNumber && historyData && !prevMoNumber.current) {
            const detail = moData?.data?.detail || null;
            const matchedItems = detail?.filter(item =>
                keywords.includes(item.product_nrm)
            ) || [];
            setDataDetail(matchedItems);
            prevMoNumber.current = moNumber;
        }
    }, [moNumber, historyData]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="home-header">
                <CardActiveMo />
            </div>
            <div className="cs-wrapper">
                <CardScale
                    variant="kapur"
                    label="KAPUR"
                    weight={scale.GW1}
                    status={scale.status.kapur}
                    material={dataDetail?.find(item => item.product_nrm === VARIANT_PRODUCT.kapur)?.product_nrm}
                    target={dataDetail?.find(item => item.product_nrm === VARIANT_PRODUCT.kapur)?.qty_plan}
                    act_qty={historyData?.data?.find(item => item.product_nrm === VARIANT_PRODUCT.kapur)?.qty_actual}
                />

                <div className="cs-divider">
                    <span className="cs-vs">vs</span>
                </div>

                <CardScale
                    variant="semen"
                    label="SEMEN"
                    weight={scale.GW2}
                    status={scale.status.semen}
                    material={dataDetail?.find(item => item.product_nrm === VARIANT_PRODUCT.semen)?.product_nrm}
                    target={dataDetail?.find(item => item.product_nrm === VARIANT_PRODUCT.semen)?.qty_plan}
                    act_qty={historyData?.data?.find(item => item.product_nrm === VARIANT_PRODUCT.semen)?.qty_actual}
                />
            </div>

            <CardScaleDetail />
            {showMoModal && <ModalInputMo onClose={() => setDismissedAt(cycleKey)} />}
        </div>
    )
}

