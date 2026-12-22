import { useEffect, useState, useRef } from 'react';
import { CardActiveMo } from '../../components/HomeMTech/CardActiveMo'
import { CardScale } from '../../components/HomeMTech/CardScale'
import { CardScaleDetail } from '../../components/HomeMTech/CardScaleDetail'
import { ModalInputMo } from '../../components/HomeMTech/ModalInputMo'
import { useMo } from '../../store/useMo'


export default function HomeMTech() {

    const [newData, setNewData] = useState();
    const wsRef = useRef(null);
    const reconnectTimer = useRef(null);
    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;
        const WS_URL = "ws://192.168.5.16:8765";
        const RECONNECT_DELAY = 3000;
        const connect = () => {
            if (!isMounted.current) return;
            const ws = new WebSocket(WS_URL);
            wsRef.current = ws;
            ws.onopen = () => {
                console.log("WebSocket connected");
            };
            ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                handleDataUpdate(data);
            };
            ws.onclose = () => {
                console.log(`WebSocket disconnected, reconnect dalam ${RECONNECT_DELAY / 1000}s...`);
                if (isMounted.current) {
                    reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY);
                }
            };
            ws.onerror = () => {
                ws.close();
            };
        };
        connect();
        return () => {
            isMounted.current = false;
            clearTimeout(reconnectTimer.current);
            wsRef.current?.close();
        };
    }, []);

    const handleDataUpdate = (newData) => {
        setNewData(newData);
    }

    const keywords = [
        "WAN Semen Abu-abu OPC Tipe I-Curah",
        "WAN Kapur 200 mesh (CaCO3) Curah",
    ];

    const { moNumber, moData, historyData } = useMo();
    const [dataDetail, setDataDetail] = useState([]);
    const prevMoNumber = useRef(null);

    // Berat masuk tapi belum ada MO aktif -> minta input nomor MO
    const hasWeight = [newData?.GW1, newData?.GW2].some(w => parseFloat(w) > 0);
    const [dismissed, setDismissed] = useState(false);
    useEffect(() => { if (!hasWeight) setDismissed(false); }, [hasWeight]);
    const showMoModal = hasWeight && !moNumber && !dismissed;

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
                    weight={newData?.GW1}
                    cycle={newData?.BC1}
                    material={dataDetail?.find(item => item.product_nrm === "WAN Kapur 200 mesh (CaCO3) Curah")?.product_nrm}
                    target={dataDetail?.find(item => item.product_nrm === "WAN Kapur 200 mesh (CaCO3) Curah")?.qty_plan}
                    act_qty={historyData?.data?.find(item => item.product_nrm === "WAN Kapur 200 mesh (CaCO3) Curah")?.qty_actual}
                />

                <div className="cs-divider">
                    <span className="cs-vs">vs</span>
                </div>

                <CardScale
                    variant="semen"
                    label="SEMEN"
                    weight={newData?.GW2}
                    cycle={newData?.BC2}
                    material={dataDetail?.find(item => item.product_nrm === "WAN Semen Abu-abu OPC Tipe I-Curah")?.product_nrm}
                    target={dataDetail?.find(item => item.product_nrm === "WAN Semen Abu-abu OPC Tipe I-Curah")?.qty_plan}
                    act_qty={historyData?.data?.find(item => item.product_nrm === "WAN Semen Abu-abu OPC Tipe I-Curah")?.qty_actual}
                />
            </div>

            <CardScaleDetail />
            {showMoModal && <ModalInputMo onClose={() => setDismissed(true)} />}
        </div>
    )
}

