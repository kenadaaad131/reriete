// FXスキャルピング タイミングツール
// プロトレーダー視点の分析システム

class FXScalpingAnalyzer {
    constructor() {
        this.currentPair = 'USDJPY';
        this.basePrice = 149.50;
        this.priceHistory = {
            '1m': [],
            '15m': [],
            '4h': []
        };
        this.initializeData();
        this.setupEventListeners();
        this.startUpdates();
        this.updateTime();
        this.displayEconomicCalendar();
    }

    initializeData() {
        // 初期価格データを生成（実際のAPIに置き換え可能）
        this.generateInitialData('1m', 100);
        this.generateInitialData('15m', 100);
        this.generateInitialData('4h', 100);
    }

    generateInitialData(timeframe, count) {
        const data = [];
        let price = this.basePrice;
        const volatility = timeframe === '1m' ? 0.002 : timeframe === '15m' ? 0.005 : 0.01;

        for (let i = 0; i < count; i++) {
            price += (Math.random() - 0.5) * volatility;
            data.push({
                time: Date.now() - (count - i) * this.getTimeframeMs(timeframe),
                open: price,
                high: price + Math.random() * volatility * 0.5,
                low: price - Math.random() * volatility * 0.5,
                close: price + (Math.random() - 0.5) * volatility * 0.3,
                volume: Math.random() * 1000000
            });
        }
        this.priceHistory[timeframe] = data;
    }

    getTimeframeMs(timeframe) {
        const map = {
            '1m': 60 * 1000,
            '15m': 15 * 60 * 1000,
            '4h': 4 * 60 * 60 * 1000
        };
        return map[timeframe] || 60 * 1000;
    }

    setupEventListeners() {
        document.getElementById('currency-pair').addEventListener('change', (e) => {
            this.currentPair = e.target.value;
            this.updateBasePrice();
            this.analyze();
        });

        document.getElementById('refresh-btn').addEventListener('click', () => {
            this.analyze();
        });
    }

    updateBasePrice() {
        const basePrices = {
            'USDJPY': 149.50,
            'EURUSD': 1.0850,
            'EURJPY': 162.20,
            'GBPJPY': 191.80,
            'GBPUSD': 1.2820
        };
        this.basePrice = basePrices[this.currentPair] || 149.50;
        this.initializeData();
    }

    startUpdates() {
        // 1分ごとに価格を更新
        setInterval(() => {
            this.updatePrices();
            this.analyze();
        }, 60000);

        // 初回分析
        this.analyze();
    }

    updateTime() {
        setInterval(() => {
            const now = new Date();
            const timeStr = now.toLocaleString('ja-JP', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
            document.getElementById('current-time').textContent = timeStr;
        }, 1000);
    }

    updatePrices() {
        ['1m', '15m', '4h'].forEach(tf => {
            const lastCandle = this.priceHistory[tf][this.priceHistory[tf].length - 1];
            const volatility = tf === '1m' ? 0.002 : tf === '15m' ? 0.005 : 0.01;
            const newPrice = lastCandle.close + (Math.random() - 0.5) * volatility;

            this.priceHistory[tf].push({
                time: Date.now(),
                open: lastCandle.close,
                high: newPrice + Math.random() * volatility * 0.3,
                low: newPrice - Math.random() * volatility * 0.3,
                close: newPrice,
                volume: Math.random() * 1000000
            });

            // 古いデータを削除
            if (this.priceHistory[tf].length > 200) {
                this.priceHistory[tf].shift();
            }
        });
    }

    // テクニカル指標計算
    calculateSMA(data, period) {
        if (data.length < period) return null;
        const slice = data.slice(-period);
        const sum = slice.reduce((acc, candle) => acc + candle.close, 0);
        return sum / period;
    }

    calculateRSI(data, period = 14) {
        if (data.length < period + 1) return 50;

        let gains = 0;
        let losses = 0;

        for (let i = data.length - period; i < data.length; i++) {
            const change = data[i].close - data[i - 1].close;
            if (change > 0) gains += change;
            else losses -= change;
        }

        const avgGain = gains / period;
        const avgLoss = losses / period;

        if (avgLoss === 0) return 100;
        const rs = avgGain / avgLoss;
        return 100 - (100 / (1 + rs));
    }

    calculateMACD(data) {
        const ema12 = this.calculateEMA(data, 12);
        const ema26 = this.calculateEMA(data, 26);

        if (!ema12 || !ema26) return { macd: 0, signal: 0, histogram: 0 };

        const macd = ema12 - ema26;
        // 簡易的なシグナル計算
        const signal = macd * 0.9;
        const histogram = macd - signal;

        return { macd, signal, histogram };
    }

    calculateEMA(data, period) {
        if (data.length < period) return null;

        const k = 2 / (period + 1);
        let ema = data.slice(-period).reduce((acc, candle) => acc + candle.close, 0) / period;

        for (let i = data.length - period + 1; i < data.length; i++) {
            ema = (data[i].close - ema) * k + ema;
        }

        return ema;
    }

    analyzeTrend(timeframe) {
        const data = this.priceHistory[timeframe];
        const ma20 = this.calculateSMA(data, 20);
        const ma50 = this.calculateSMA(data, 50);
        const rsi = this.calculateRSI(data, 14);
        const macd = this.calculateMACD(data);
        const currentPrice = data[data.length - 1].close;

        let trend = 'neutral';
        let trendStrength = 0;

        // トレンド判定
        if (ma20 && ma50) {
            if (currentPrice > ma20 && ma20 > ma50) {
                trend = 'bullish';
                trendStrength = Math.min(((currentPrice - ma50) / ma50) * 1000, 100);
            } else if (currentPrice < ma20 && ma20 < ma50) {
                trend = 'bearish';
                trendStrength = Math.min(((ma50 - currentPrice) / ma50) * 1000, 100);
            }
        }

        return {
            trend,
            trendStrength,
            ma20,
            ma50,
            rsi,
            macd,
            currentPrice
        };
    }

    analyze() {
        // 各時間足を分析
        const analysis1m = this.analyzeTrend('1m');
        const analysis15m = this.analyzeTrend('15m');
        const analysis4h = this.analyzeTrend('4h');

        // 現在価格を表示
        this.displayCurrentPrice(analysis1m.currentPrice);

        // 各時間足の分析を表示
        this.displayTimeframeAnalysis('1m', analysis1m);
        this.displayTimeframeAnalysis('15m', analysis15m);
        this.displayTimeframeAnalysis('4h', analysis4h);

        // 総合シグナルを生成
        const overallSignal = this.generateOverallSignal(analysis1m, analysis15m, analysis4h);
        this.displayOverallSignal(overallSignal);

        // エントリーアドバイスを生成
        this.generateEntryAdvice(analysis1m, analysis15m, analysis4h, overallSignal);

        // アクションプランを生成
        this.generateActionPlan(analysis1m, analysis15m, analysis4h, overallSignal);

        // リスク管理を計算
        this.calculateRiskManagement(analysis1m, overallSignal);
    }

    displayCurrentPrice(price) {
        const priceEl = document.getElementById('current-price');
        const changeEl = document.getElementById('price-change');

        // 通貨ペアに応じた桁数
        const decimals = this.currentPair === 'USDJPY' || this.currentPair.endsWith('JPY') ? 2 : 4;
        priceEl.textContent = price.toFixed(decimals);

        // 変動を計算（デモ）
        const change = (Math.random() - 0.5) * 0.1;
        const changePercent = (Math.random() - 0.5) * 0.2;

        changeEl.textContent = `${change >= 0 ? '+' : ''}${change.toFixed(decimals)} (${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%)`;
        changeEl.className = 'price-change ' + (change >= 0 ? 'up' : 'down');
    }

    displayTimeframeAnalysis(timeframe, analysis) {
        const decimals = this.currentPair.endsWith('JPY') ? 2 : 4;

        // トレンド表示
        const trendEl = document.getElementById(`trend-${timeframe}`);
        const trendClass = analysis.trend === 'bullish' ? 'bullish' : analysis.trend === 'bearish' ? 'bearish' : 'neutral';
        const trendText = analysis.trend === 'bullish' ? '上昇トレンド 📈' : analysis.trend === 'bearish' ? '下降トレンド 📉' : '横ばい ➡️';

        trendEl.className = `trend-indicator ${trendClass}`;
        trendEl.querySelector('.trend-value').textContent = trendText;

        // 指標表示
        document.getElementById(`ma20-${timeframe}`).textContent = analysis.ma20 ? analysis.ma20.toFixed(decimals) : '---';
        document.getElementById(`ma50-${timeframe}`).textContent = analysis.ma50 ? analysis.ma50.toFixed(decimals) : '---';
        document.getElementById(`rsi-${timeframe}`).textContent = analysis.rsi.toFixed(1);

        // MACD表示
        const macdStatus = analysis.macd.histogram > 0 ? '強気 ↑' : '弱気 ↓';
        document.getElementById(`macd-${timeframe}`).textContent = macdStatus;
    }

    generateOverallSignal(analysis1m, analysis15m, analysis4h) {
        // 各時間足の重み付け（4時間足を最重要視）
        const weights = { '4h': 0.5, '15m': 0.3, '1m': 0.2 };

        let score = 0;

        // トレンドスコア
        const trendScores = {
            '4h': analysis4h.trend === 'bullish' ? 1 : analysis4h.trend === 'bearish' ? -1 : 0,
            '15m': analysis15m.trend === 'bullish' ? 1 : analysis15m.trend === 'bearish' ? -1 : 0,
            '1m': analysis1m.trend === 'bullish' ? 1 : analysis1m.trend === 'bearish' ? -1 : 0
        };

        score = trendScores['4h'] * weights['4h'] +
                trendScores['15m'] * weights['15m'] +
                trendScores['1m'] * weights['1m'];

        // RSIによる調整
        if (analysis15m.rsi > 70) score -= 0.2; // 買われすぎ
        if (analysis15m.rsi < 30) score += 0.2; // 売られすぎ

        // MACDによる調整
        if (analysis15m.macd.histogram > 0) score += 0.1;
        else score -= 0.1;

        // シグナル判定
        let signal, strength;
        if (score > 0.5) {
            signal = 'strong-long';
            strength = '強い買いシグナル 🟢🟢🟢';
        } else if (score > 0.2) {
            signal = 'long';
            strength = '買いシグナル 🟢';
        } else if (score < -0.5) {
            signal = 'strong-short';
            strength = '強い売りシグナル 🔴🔴🔴';
        } else if (score < -0.2) {
            signal = 'short';
            strength = '売りシグナル 🔴';
        } else {
            signal = 'neutral';
            strength = '様子見 ⚪';
        }

        return { signal, strength, score };
    }

    displayOverallSignal(overallSignal) {
        const signalEl = document.getElementById('overall-signal');
        const strengthEl = document.getElementById('signal-strength');

        const signalTexts = {
            'strong-long': '強いロングシグナル',
            'long': 'ロングシグナル',
            'neutral': '様子見',
            'short': 'ショートシグナル',
            'strong-short': '強いショートシグナル'
        };

        signalEl.textContent = signalTexts[overallSignal.signal];
        signalEl.className = `signal-badge ${overallSignal.signal}`;
        strengthEl.textContent = overallSignal.strength;
    }

    generateEntryAdvice(analysis1m, analysis15m, analysis4h, overallSignal) {
        const longAdviceEl = document.getElementById('long-advice');
        const shortAdviceEl = document.getElementById('short-advice');

        // ロングアドバイス
        if (overallSignal.signal.includes('long')) {
            const conditions = [];
            if (analysis4h.trend === 'bullish') conditions.push('4時間足が上昇トレンド');
            if (analysis15m.trend === 'bullish') conditions.push('15分足が上昇トレンド');
            if (analysis1m.rsi < 70) conditions.push('RSIが買われすぎではない');
            if (analysis15m.macd.histogram > 0) conditions.push('MACDが上向き');

            longAdviceEl.innerHTML = `
                <div class="advice-status active">
                    ${overallSignal.signal === 'strong-long' ? '🔥 強い' : ''}エントリー可能
                </div>
                <div class="entry-conditions">
                    <h4>エントリー条件:</h4>
                    <ul>
                        ${conditions.map(c => `<li>${c}</li>`).join('')}
                    </ul>
                    <p style="margin-top: 15px;"><strong>タイミング:</strong></p>
                    <p>• 1分足で押し目を待つ</p>
                    <p>• 移動平均線でサポートされたら買い</p>
                    <p>• ストップロスは直近安値の下</p>
                </div>
            `;
        } else {
            longAdviceEl.innerHTML = '<div class="advice-status">現在は適切なロングエントリーポイントではありません</div>';
        }

        // ショートアドバイス
        if (overallSignal.signal.includes('short')) {
            const conditions = [];
            if (analysis4h.trend === 'bearish') conditions.push('4時間足が下降トレンド');
            if (analysis15m.trend === 'bearish') conditions.push('15分足が下降トレンド');
            if (analysis1m.rsi > 30) conditions.push('RSIが売られすぎではない');
            if (analysis15m.macd.histogram < 0) conditions.push('MACDが下向き');

            shortAdviceEl.innerHTML = `
                <div class="advice-status active">
                    ${overallSignal.signal === 'strong-short' ? '🔥 強い' : ''}エントリー可能
                </div>
                <div class="entry-conditions">
                    <h4>エントリー条件:</h4>
                    <ul>
                        ${conditions.map(c => `<li>${c}</li>`).join('')}
                    </ul>
                    <p style="margin-top: 15px;"><strong>タイミング:</strong></p>
                    <p>• 1分足で戻り売りを待つ</p>
                    <p>• 移動平均線でレジスタンスされたら売り</p>
                    <p>• ストップロスは直近高値の上</p>
                </div>
            `;
        } else {
            shortAdviceEl.innerHTML = '<div class="advice-status">現在は適切なショートエントリーポイントではありません</div>';
        }
    }

    generateActionPlan(analysis1m, analysis15m, analysis4h, overallSignal) {
        const planEl = document.getElementById('action-plan-content');
        const currentHour = new Date().getHours();

        let plan = '';

        // 経済指標を考慮
        const upcomingEvents = this.getUpcomingEvents();
        const hasHighImpactSoon = upcomingEvents.some(e => e.impact === 'high' && this.isEventSoon(e.time));

        if (hasHighImpactSoon) {
            plan += '<div class="plan-step">⚠️ <strong>重要:</strong> 30分以内に高影響度の経済指標があります。エントリーは見送り、発表後の動きを待ちましょう。</div>';
        }

        if (overallSignal.signal === 'strong-long') {
            plan += `
                <div class="plan-step">
                    <strong>1. エントリー準備</strong><br>
                    4時間足と15分足が上昇トレンドを形成。強いロングの機会です。
                </div>
                <div class="plan-step">
                    <strong>2. エントリーポイント</strong><br>
                    1分足で押し目を確認。MA20付近でサポートされたらロングエントリー。
                </div>
                <div class="plan-step">
                    <strong>3. 利確目標</strong><br>
                    第一目標: +20pips、第二目標: +40pips。半分ずつ利確推奨。
                </div>
            `;
        } else if (overallSignal.signal === 'long') {
            plan += `
                <div class="plan-step">
                    <strong>1. 慎重にエントリー</strong><br>
                    ロングバイアスはありますが、確認が必要です。
                </div>
                <div class="plan-step">
                    <strong>2. エントリー条件</strong><br>
                    1分足で明確な上昇サインを確認してからエントリー。
                </div>
            `;
        } else if (overallSignal.signal === 'strong-short') {
            plan += `
                <div class="plan-step">
                    <strong>1. エントリー準備</strong><br>
                    4時間足と15分足が下降トレンド。強いショートの機会です。
                </div>
                <div class="plan-step">
                    <strong>2. エントリーポイント</strong><br>
                    1分足で戻り売りを確認。MA20付近でレジスタンスされたらショートエントリー。
                </div>
                <div class="plan-step">
                    <strong>3. 利確目標</strong><br>
                    第一目標: -20pips、第二目標: -40pips。半分ずつ利確推奨。
                </div>
            `;
        } else if (overallSignal.signal === 'short') {
            plan += `
                <div class="plan-step">
                    <strong>1. 慎重にエントリー</strong><br>
                    ショートバイアスはありますが、確認が必要です。
                </div>
                <div class="plan-step">
                    <strong>2. エントリー条件</strong><br>
                    1分足で明確な下降サインを確認してからエントリー。
                </div>
            `;
        } else {
            plan += `
                <div class="plan-step">
                    <strong>現在は様子見推奨</strong><br>
                    明確なトレンドが形成されていません。次のチャンスを待ちましょう。
                </div>
                <div class="plan-step">
                    <strong>監視ポイント</strong><br>
                    • 15分足でトレンドが形成されるか<br>
                    • RSIが買われすぎ/売られすぎゾーンから戻るか<br>
                    • 経済指標発表後の動き
                </div>
            `;
        }

        // 時間帯による追加アドバイス
        if (currentHour >= 9 && currentHour < 10) {
            plan += '<div class="plan-step">💡 <strong>東京市場オープン直後</strong>: ボラティリティが高い時間帯です。慎重に。</div>';
        } else if (currentHour >= 16 && currentHour < 17) {
            plan += '<div class="plan-step">💡 <strong>ロンドン市場オープン</strong>: 大きな動きが期待できる時間帯です。</div>';
        } else if (currentHour >= 22 && currentHour < 23) {
            plan += '<div class="plan-step">💡 <strong>NY市場オープン</strong>: 流動性が最も高い時間帯です。</div>';
        }

        planEl.innerHTML = plan;
    }

    calculateRiskManagement(analysis1m, overallSignal) {
        const currentPrice = analysis1m.currentPrice;
        const decimals = this.currentPair.endsWith('JPY') ? 2 : 4;
        const pipValue = this.currentPair.endsWith('JPY') ? 0.01 : 0.0001;

        // ストップロスとテイクプロフィットを計算
        let stopLoss, takeProfit;

        if (overallSignal.signal.includes('long')) {
            stopLoss = currentPrice - (20 * pipValue); // 20pips下
            takeProfit = currentPrice + (40 * pipValue); // 40pips上
        } else if (overallSignal.signal.includes('short')) {
            stopLoss = currentPrice + (20 * pipValue); // 20pips上
            takeProfit = currentPrice - (40 * pipValue); // 40pips下
        } else {
            stopLoss = currentPrice - (15 * pipValue);
            takeProfit = currentPrice + (30 * pipValue);
        }

        document.getElementById('stop-loss').textContent = stopLoss.toFixed(decimals);
        document.getElementById('take-profit').textContent = takeProfit.toFixed(decimals);

        // 推奨ロット（リスクに応じて調整）
        const lotSize = overallSignal.signal.includes('strong') ? 0.02 : 0.01;
        document.getElementById('recommended-lot').textContent = lotSize.toFixed(2);
    }

    displayEconomicCalendar() {
        const calendarEl = document.getElementById('calendar-events');
        const adviceEl = document.getElementById('market-advice');

        const events = this.getTodayEvents();

        if (events.length === 0) {
            calendarEl.innerHTML = '<p>本日は重要な経済指標の発表はありません。</p>';
            adviceEl.className = 'market-advice safe';
            adviceEl.textContent = '✅ 通常通りトレード可能です。ただし、突発的なニュースには注意しましょう。';
            return;
        }

        let html = '';
        events.forEach(event => {
            html += `
                <div class="calendar-event ${event.impact}-impact">
                    <span class="event-time">${event.time}</span>
                    <span class="event-name">${event.name}</span>
                    <span class="event-impact impact-${event.impact}">${this.getImpactLabel(event.impact)}</span>
                </div>
            `;
        });

        calendarEl.innerHTML = html;

        // アドバイスを生成
        const highImpactEvents = events.filter(e => e.impact === 'high');
        const upcomingHighImpact = highImpactEvents.find(e => this.isEventSoon(e.time));

        if (upcomingHighImpact) {
            adviceEl.className = 'market-advice warning';
            adviceEl.textContent = `⚠️ ${upcomingHighImpact.time}に高影響度イベント「${upcomingHighImpact.name}」があります。発表30分前から発表後15分はエントリーを避けましょう。`;
        } else if (highImpactEvents.length > 0) {
            adviceEl.className = 'market-advice caution';
            adviceEl.textContent = '⚡ 本日は重要指標があります。発表時刻前後はボラティリティが高まるため注意してください。';
        } else {
            adviceEl.className = 'market-advice safe';
            adviceEl.textContent = '✅ 本日は重要指標が少なく、比較的安定したトレードが可能です。';
        }
    }

    getTodayEvents() {
        // 実際には経済指標APIから取得
        // ここではデモデータを返す
        const now = new Date();
        const hour = now.getHours();

        const allEvents = [
            { time: '08:50', name: '日本GDP速報値', impact: 'high', hour: 8 },
            { time: '10:30', name: 'オーストラリア雇用統計', impact: 'high', hour: 10 },
            { time: '16:00', name: 'ドイツ消費者物価指数', impact: 'medium', hour: 16 },
            { time: '18:30', name: 'イギリス小売売上高', impact: 'high', hour: 18 },
            { time: '21:30', name: 'アメリカ雇用統計', impact: 'high', hour: 21 },
            { time: '22:15', name: 'アメリカ鉱工業生産', impact: 'medium', hour: 22 },
            { time: '23:00', name: 'アメリカISM製造業景況指数', impact: 'high', hour: 23 }
        ];

        // ランダムに2-4個のイベントを選択（時間を考慮）
        const numEvents = Math.floor(Math.random() * 3) + 2;
        const selectedEvents = [];

        for (let i = 0; i < numEvents; i++) {
            const event = allEvents[Math.floor(Math.random() * allEvents.length)];
            if (!selectedEvents.find(e => e.name === event.name)) {
                selectedEvents.push(event);
            }
        }

        return selectedEvents.sort((a, b) => a.hour - b.hour);
    }

    getUpcomingEvents() {
        return this.getTodayEvents();
    }

    isEventSoon(eventTime) {
        const [eventHour, eventMinute] = eventTime.split(':').map(Number);
        const now = new Date();
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();

        const eventTotalMinutes = eventHour * 60 + eventMinute;
        const currentTotalMinutes = currentHour * 60 + currentMinute;

        // 30分以内かチェック
        return Math.abs(eventTotalMinutes - currentTotalMinutes) <= 30;
    }

    getImpactLabel(impact) {
        const labels = {
            'high': '高影響',
            'medium': '中影響',
            'low': '低影響'
        };
        return labels[impact] || impact;
    }
}

// アプリケーション起動
document.addEventListener('DOMContentLoaded', () => {
    new FXScalpingAnalyzer();
});
