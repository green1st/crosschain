const express = require('express');
const cors = require('cors');
const path = require('path');
const axios = require('axios');
const crypto = require('crypto-js');
const { Client, Wallet, xrpToDrops } = require('xrpl');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'src/static')));

// Bitget API Service
class BitgetService {
    constructor() {
        this.api_key = process.env.BITGET_API_KEY || "YOUR_BITGET_API_KEY";
        this.secret_key = process.env.BITGET_SECRET_KEY || "YOUR_BITGET_SECRET_KEY";
        this.passphrase = process.env.BITGET_PASSPHRASE || "YOUR_BITGET_PASSPHRASE";
        this.base_url = process.env.BITGET_BASE_URL || "https://api.bitget.com";
    }

    // Generate signature for Bitget API authentication
    _generateSignature(method, requestPath, body = '', timestamp) {
        const message = timestamp + method.toUpperCase() + requestPath + body;
        return crypto.HmacSHA256(message, this.secret_key).toString(crypto.enc.Base64);
    }

    // Generate headers for Bitget API requests
    _getHeaders(method, requestPath, body = '') {
        const timestamp = Date.now().toString();
        const signature = this._generateSignature(method, requestPath, body, timestamp);
        
        return {
            'ACCESS-KEY': this.api_key,
            'ACCESS-SIGN': signature,
            'ACCESS-TIMESTAMP': timestamp,
            'ACCESS-PASSPHRASE': this.passphrase,
            'Content-Type': 'application/json',
            'locale': 'en-US'
        };
    }

    async getDepositRecords(coin, startTime, endTime, limit = 100) {
        try {
            const requestPath = `/api/v2/spot/wallet/deposit-records?coin=${coin}&startTime=${startTime}&endTime=${endTime}&limit=${limit}`;
            const headers = this._getHeaders('GET', requestPath);
            
            console.log(`📋 Getting deposit records for ${coin}...`);
            
            // Check if API credentials are placeholder
            if (this.api_key === "YOUR_BITGET_API_KEY") {
                console.log("⚠️  Using placeholder API credentials. Replace with real Bitget API credentials in .env file.");
                return { 
                    code: '00000', 
                    data: [] 
                };
            }

            const response = await axios.get(`${this.base_url}${requestPath}`, { headers });
            console.log(`✅ Deposit records retrieved: ${response.data.data.length} records`);
            return response.data;
            
        } catch (error) {
            console.error('❌ Error getting deposit records:', error.response?.data || error.message);
            throw new Error(`Failed to get deposit records: ${error.response?.data?.msg || error.message}`);
        }
    }

    async waitForDepositConfirmation(coin, expectedAmount, txHash, maxWaitTime = 900000) { // 15 minutes max
        const startTime = Date.now();
        const endTime = startTime + maxWaitTime;
        const pollInterval = 30000; // Check every 30 seconds
        
        console.log(`⏳ Waiting for ${coin} deposit confirmation...`);
        console.log(`💰 Expected amount: ${expectedAmount}`);
        console.log(`🔍 Transaction hash: ${txHash}`);
        console.log(`⏰ Max wait time: ${maxWaitTime / 60000} minutes`);
        
        while (Date.now() < endTime) {
            try {
                const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
                console.log(`🔍 Checking deposits... (${elapsedTime}s elapsed)`);
                
                // Get recent deposit records
                const lookbackTime = Date.now() - (30 * 60 * 1000); // Look back 30 minutes
                const currentTime = Date.now();
                
                console.log(`📋 Querying deposits from ${new Date(lookbackTime).toISOString()} to ${new Date(currentTime).toISOString()}`);
                
                const depositRecords = await this.getDepositRecords(coin, lookbackTime, currentTime);
                console.log(`📋 Deposit API response:`, JSON.stringify(depositRecords, null, 2));
                
                if (depositRecords.code === '00000' && depositRecords.data) {
                    console.log(`📋 Found ${depositRecords.data.length} deposit records for ${coin}`);
                    
                    // Look for matching deposit
                    const matchingDeposit = depositRecords.data.find(deposit => {
                        const amountMatch = Math.abs(parseFloat(deposit.size) - parseFloat(expectedAmount)) < 0.001;
                        const statusConfirmed = deposit.status === 'success' || deposit.status === 'SUCCESS';
                        const txIdMatch = deposit.tradeId === txHash; // Match by transaction hash
                        
                        console.log(`🔍 Checking deposit:`, {
                            amount: deposit.size,
                            expectedAmount,
                            amountMatch,
                            status: deposit.status,
                            statusConfirmed,
                            txId: deposit.tradeId,
                            expectedTxHash: txHash,
                            txIdMatch,
                            createdTime: deposit.createdTime
                        });
                        
                        return amountMatch && statusConfirmed && txIdMatch;
                    });
                    
                    if (matchingDeposit) {
                        console.log(`✅ Deposit confirmed! Amount: ${matchingDeposit.amount} ${coin}`);
                        console.log(`✅ Transaction ID: ${matchingDeposit.txId}`);
                        console.log(`✅ Status: ${matchingDeposit.status}`);
                        console.log(`✅ Created: ${matchingDeposit.createdTime}`);
                        return { success: true, deposit: matchingDeposit };
                    } else {
                        console.log(`⏳ No matching confirmed deposit found yet.`);
                    }
                } else {
                    console.log(`⚠️  Failed to get deposit records:`, depositRecords);
                }
                
                console.log(`⏳ Waiting ${pollInterval/1000} seconds before next check...`);
                await new Promise(resolve => setTimeout(resolve, pollInterval));
                
            } catch (error) {
                console.error('❌ Error checking deposit status:', error.message);
                console.error('❌ Full error:', error);
                // Continue polling despite errors
                console.log(`⏳ Retrying in ${pollInterval/1000} seconds...`);
                await new Promise(resolve => setTimeout(resolve, pollInterval));
            }
        }
        
        console.log(`⏰ Timeout waiting for deposit confirmation after ${maxWaitTime/60000} minutes`);
        return { success: false, error: 'Deposit confirmation timeout' };
    }

    async getDepositAddress(coin, chain) {
        try {
            const requestPath = `/api/spot/v1/wallet/deposit-address?coin=${coin}&chain=${chain}`;
            const headers = this._getHeaders('GET', requestPath);
            
            console.log(`🏦 Getting deposit address for ${coin} on ${chain}...`);
            
            // Hardcoded Bitget deposit address and tag for RLUSD
            if (coin === 'RLUSD' && chain === 'XRPL') {
                console.log("✅ Using hardcoded Bitget deposit address for RLUSD.");
                return { 
                    code: '00000', 
                    data: { 
                        address: 'rGDreBvnHrX1get7na3J4oowN19ny4GzFn',
                        tag: '102717160'
                    } 
                };
            }

            const response = await axios.get(`${this.base_url}${requestPath}`, { headers });
            console.log(`✅ Deposit address retrieved: ${response.data.data.address}`);
            return response.data;
            
        } catch (error) {
            console.error('❌ Error getting deposit address:', error.response?.data || error.message);
            throw new Error(`Failed to get deposit address: ${error.response?.data?.msg || error.message}`);
        }
    }

    async getQuotedPrice(fromCoin, toCoin, fromCoinSize) {
        try {
            const requestPath = '/api/v2/convert/quoted-price';
            const body = JSON.stringify({
                fromCoin,
                toCoin,
                fromCoinSize: fromCoinSize.toString()
            });
            const headers = this._getHeaders('POST', requestPath, body);

            console.log(`📋 Getting quoted price for ${fromCoinSize} ${fromCoin} to ${toCoin}...`);
            console.log(`📋 Quoted price request path: ${requestPath}`);
            console.log(`📋 Quoted price request body:`, body);

            if (this.api_key === "YOUR_BITGET_API_KEY") {
                console.log("⚠️  Using placeholder API credentials. Replace with real Bitget API credentials in .env file.");
                const simulatedCnvtPrice = (parseFloat(fromCoinSize) * 0.99).toFixed(8); // Simulate a price
                console.log(`🎭 Simulated quoted price: ${simulatedCnvtPrice}`);
                return {
                    code: '00000',
                    data: {
                        cnvtPrice: simulatedCnvtPrice,
                        toCoinSize: (parseFloat(fromCoinSize) * 0.99).toFixed(8)
                    }
                };
            }

            const response = await axios.post(`${this.base_url}${requestPath}`, body, { headers });
            console.log(`✅ Quoted price API response:`, JSON.stringify(response.data, null, 2));
            return response.data;

        } catch (error) {
            console.error('❌ Error getting quoted price:', error.response?.data || error.message);
            throw new Error(`Failed to get quoted price: ${error.response?.data?.msg || error.message}`);
        }
    }

    async convertCurrency(fromCoin, toCoin, amount) {
        try {
            // Step 1: Get quoted price
            console.log(`💱 Getting quoted price for ${amount} ${fromCoin} to ${toCoin}...`);
            const quotedPriceResponse = await this.getQuotedPrice(fromCoin, 'BTC', amount);

            if (quotedPriceResponse.code !== '00000' || !quotedPriceResponse.data) {
                throw new Error(`Failed to get quoted price: ${quotedPriceResponse.msg || 'Unknown error'}`);
            }

            const cnvtPrice = quotedPriceResponse.data.cnvtPrice;
            console.log(`✅ Quoted price obtained: ${cnvtPrice}`);

            const requestPath = '/api/v2/convert/trade';
            const body = JSON.stringify({
                fromCoin,
                toCoin: 'BTC',
                fromCoinSize: amount.toString(),
                cnvtPrice: cnvtPrice
            });
            const headers = this._getHeaders('POST', requestPath, body);
            
            console.log(`💱 Converting ${amount} ${fromCoin} to BTC...`);
            console.log(`📋 Convert request path: ${requestPath}`);
            console.log(`📋 Convert request body:`, body);
            
            // Check if API credentials are placeholder
            if (this.api_key === "YOUR_BITGET_API_KEY") {
                console.log("⚠️  Using placeholder API credentials. Replace with real Bitget API credentials in .env file.");
                const convertedAmount = parseFloat(amount) * 0.998; // Simulate 0.2% conversion fee
                console.log(`🎭 Simulated conversion result: ${convertedAmount.toFixed(2)} ${toCoin}`);
                return { 
                    code: '00000', 
                    data: { 
                        orderId: `convert_${Date.now()}`,
                        convertedAmount: convertedAmount.toFixed(2)
                    } 
                };
            }

            console.log(`🌐 Making API request to: ${this.base_url}${requestPath}`);
            const response = await axios.post(`${this.base_url}${requestPath}`, body, { headers });
            console.log(`✅ Conversion API response:`, JSON.stringify(response.data, null, 2));
            console.log(`✅ Conversion successful. Order ID: ${response.data.data.orderId}`);
            return response.data;
            
        } catch (error) {
            console.error('❌ Error converting currency:', error.response?.data || error.message);
            console.error('❌ Error details:', {
                status: error.response?.status,
                statusText: error.response?.statusText,
                data: error.response?.data
            });
            throw new Error(`Failed to convert currency: ${error.response?.data?.msg || error.message}`);
        }
    }

    async withdraw(coin, address, chain, amount) {
        try {
            const requestPath = '/api/spot/v1/wallet/withdrawal';
            const body = JSON.stringify({
                coin,
                address,
                chain,
                amount: amount.toString()
            });
            const headers = this._getHeaders('POST', requestPath, body);
            
            console.log(`💸 Withdrawing ${amount} ${coin} to ${address} on ${chain}...`);
            console.log(`📋 Withdraw request path: ${requestPath}`);
            console.log(`📋 Withdraw request body:`, body);
            console.log(`⚠️  IMPORTANT: Ensure address format matches the selected chain to prevent fund loss!`);
            
            // Check if API credentials are placeholder
            if (this.api_key === "YOUR_BITGET_API_KEY") {
                console.log("⚠️  Using placeholder API credentials. Replace with real Bitget API credentials in .env file.");
                console.log(`🎭 Simulated withdrawal to ${address} on ${chain}`);
                return { 
                    code: '00000', 
                    data: { 
                        orderId: `withdraw_${Date.now()}`,
                        txId: `simulated_tx_${Date.now()}`
                    } 
                };
            }

            console.log(`🌐 Making API request to: ${this.base_url}${requestPath}`);
            const response = await axios.post(`${this.base_url}${requestPath}`, body, { headers });
            console.log(`✅ Withdrawal API response:`, JSON.stringify(response.data, null, 2));
            console.log(`✅ Withdrawal successful. Order ID: ${response.data.data.orderId}`);
            return response.data;
            
        } catch (error) {
            console.error('❌ Error withdrawing:', error.response?.data || error.message);
            console.error('❌ Error details:', {
                status: error.response?.status,
                statusText: error.response?.statusText,
                data: error.response?.data
            });
            throw new Error(`Failed to withdraw: ${error.response?.data?.msg || error.message}`);
        }
    }
}

class XRPLService {
    constructor() {
        this.network = process.env.XRPL_NETWORK || 'mainnet';
        this.websocketUrl = process.env.XRPL_WEBSOCKET_URL || 'wss://xrplcluster.com/';
        this.rlusdIssuer = process.env.RLUSD_ISSUER || 'rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De';
        this.client = null;
    }

    async connect() {
        if (!this.client) {
            this.client = new Client(this.websocketUrl);
        }
        
        if (!this.client.isConnected()) {
            console.log(`🔗 Connecting to XRPL ${this.network}...`);
            await this.client.connect();
            console.log(`✅ Connected to XRPL ${this.network}`);
        }
    }

    async disconnect() {
        if (this.client && this.client.isConnected()) {
            await this.client.disconnect();
            console.log('🔌 Disconnected from XRPL');
        }
    }

    async sendRLUSD(seed, destination, amount, destinationTag = null) {
        try {
            await this.connect();
            
            console.log(`💸 Sending ${amount} RLUSD from XRPL to ${destination}...`);
            
            // Create wallet from seed
            const wallet = Wallet.fromSeed(seed);
            console.log(`📝 Sender address: ${wallet.classicAddress}`);
            
            // Prepare payment transaction
            const payment = {
                TransactionType: "Payment",
                Account: wallet.classicAddress,
                Amount: {
                    currency: "524C555344000000000000000000000000000000",
                    value: amount.toString(),
                    issuer: this.rlusdIssuer
                },
                Destination: destination
            };

            // Add destination tag if provided
            if (destinationTag) {
                payment.DestinationTag = parseInt(destinationTag);
            }

            console.log('🔄 Preparing transaction...');
            const prepared = await this.client.autofill(payment);
            
            console.log('✍️  Signing transaction...');
            const signed = wallet.sign(prepared);
            
            console.log("📡 Submitting transaction to XRPL...");
            const result = await this.client.submitAndWait(signed.tx_blob);
            console.log("📝 XRPL transaction result:", JSON.stringify(result, null, 2));
            
            if (result.result.meta.TransactionResult === "tesSUCCESS") {
                console.log(`✅ XRPL transaction successful! Hash: ${result.result.hash}`);
                return {
                    success: true,
                    txHash: result.result.hash,
                    transaction: result.result,
                    fee: result.result.Fee,
                    sequence: result.result.Sequence
                };
            } else {
                console.error(`❌ XRPL transaction failed: ${result.result.meta.TransactionResult}`);
                return {
                    success: false,
                    error: result.result.meta.TransactionResult || 'XRPL transaction failed with unknown error',
                    transaction: result.result
                };
            }
            
        } catch (error) {
            console.error("❌ XRPL Transaction Error:", error.message);
            throw error; // Re-throw to be caught by the route handler
        } finally {
            await this.disconnect();
        }
    }

    async getAccountInfo(address) {
        try {
            await this.connect();
            const accountInfo = await this.client.request({
                command: "account_info",
                account: address
            });
            return accountInfo.result;
        } catch (error) {
            console.error("❌ Error getting account info:", error.message);
            throw error;
        } finally {
            await this.disconnect();
        }
    }
}

// Initialize services
const bitgetService = new BitgetService();
const xrplService = new XRPLService();
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'src/static', 'index.html'));
});

app.get('/api/crosschain/supported-networks', (req, res) => {
    const networks = [
        { id: 'ethereum', name: 'Ethereum (ETH)', token: 'USDC (ERC20)' },
        { id: 'binance-smart-chain', name: 'Binance Smart Chain (BNB)', token: 'USDC (BEP20)' },
        { id: 'solana', name: 'Solana (SOL)', token: 'USDC (SPL)' },
        { id: 'polygon', name: 'Polygon (MATIC)', token: 'USDC (Polygon)' },
        { id: 'arbitrum', name: 'Arbitrum (ARB)', token: 'USDC (Arbitrum)' },
        { id: 'optimism', name: 'Optimism (OP)', token: 'USDC (Optimism)' }
    ];
    res.json(networks);
});

app.post('/api/crosschain/start-crosschain', async (req, res) => {
    const { rlusd_amount, destination_network, xrpl_seed, destination_address } = req.body;

    if (!rlusd_amount || !destination_network || !xrpl_seed || !destination_address) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    try {
        // Step 1: Get Bitget deposit address for RLUSD
        console.log('🏦 Step 1: Getting Bitget deposit address for RLUSD...');
        const depositAddressResult = await bitgetService.getDepositAddress('RLUSD', 'XRPL');
        if (depositAddressResult.code !== '00000') {
            throw new Error('Failed to get Bitget deposit address');
        }
        const bitgetDepositAddress = depositAddressResult.data.address;
        const destinationTag = depositAddressResult.data.tag;
        
        await new Promise(resolve => setTimeout(resolve, 1000)); // UI delay

        // Step 2: Send RLUSD from user's XRPL wallet to Bitget
        console.log('💸 Step 2: Sending RLUSD from XRPL to Bitget...');
        const xrplTxResult = await xrplService.sendRLUSD(xrpl_seed, bitgetDepositAddress, rlusd_amount, destinationTag);
        if (!xrplTxResult.success) {
            console.error(`❌ XRPL transaction failed with result:`, xrplTxResult.transaction);
            throw new Error(`Failed to send RLUSD from XRPL: ${xrplTxResult.error || 'Unknown error'}`);
        }
        
        // Step 2.5: Wait for deposit confirmation at Bitget
        console.log("⏳ Step 2.5: Waiting for RLUSD deposit confirmation at Bitget...");
        const depositConfirmation = await bitgetService.waitForDepositConfirmation('RLUSD', rlusd_amount, xrplTxResult.txHash);
        
        if (!depositConfirmation.success) {
            throw new Error(`Deposit confirmation failed: ${depositConfirmation.error}`);
        }

        // Step 3: Convert RLUSD to USDC on Bitget
        console.log("💱 Step 3: Converting RLUSD to USDC on Bitget...");
        const convertResult = await bitgetService.convertCurrency("RLUSD", "USDC", rlusd_amount);
        console.log("📝 Bitget Convert Result:", JSON.stringify(convertResult, null, 2));
        if (convertResult.code !== '00000') {
            throw new Error('Failed to convert RLUSD to USDC on Bitget');
        }
        
        // Step 3.5: Wait for conversion completion at Bitget
        console.log("⏳ Step 3.5: Waiting for RLUSD to USDC conversion completion at Bitget...");
        console.log("📋 Note: CEX conversion typically takes 1-5 minutes to complete");
        console.log("💡 In production, this should use Bitget's order status API");
        
        // For now, we'll use a delay to simulate waiting for conversion completion
        // In production, this should be replaced with actual conversion status checking
        await new Promise(resolve => setTimeout(resolve, 15000)); // 15 seconds delay to simulate conversion processing
        
        console.log("✅ Assuming conversion has been completed by Bitget (in production, verify via API)");

        // Step 4: Withdraw USDC from Bitget to destination network
        console.log("💸 Step 4: Withdrawing USDC from Bitget to destination network...");
        const withdrawResult = await bitgetService.withdraw("USDC", destination_address, destination_network, convertResult.data.convertedAmount);
        console.log("📝 Bitget Withdraw Result:", JSON.stringify(withdrawResult, null, 2));
        if (withdrawResult.code !== '00000') {
            throw new Error('Failed to withdraw USDC from Bitget');
        }

        console.log('🎉 CrossChain transaction completed successfully!');

        res.json({
            success: true,
            data: {
                xrpl_transaction: xrplTxResult.txHash,
                convert_order_id: convertResult.data.orderId,
                withdraw_order_id: withdrawResult.data.withdrawId,
                original_amount: rlusd_amount,
                converted_amount: convertResult.data.convertedAmount,
                destination_network: destination_network,
                destination_address: destination_address,
                bitget_deposit_address: bitgetDepositAddress,
                destination_tag: destinationTag
            }
        });

    } catch (error) {
        console.error('❌ CrossChain Transaction Error:', error.message);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get XRPL account info and RLUSD balance
app.post('/api/xrpl/account-info', async (req, res) => {
    const { xrpl_seed } = req.body;

    if (!xrpl_seed) {
        return res.status(400).json({ success: false, message: 'XRPL seed is required' });
    }

    try {
        await xrplService.connect();
        
        // Create wallet from seed to get address
        const { Wallet } = require('xrpl');
        const wallet = Wallet.fromSeed(xrpl_seed);
        const address = wallet.classicAddress;
        
        console.log(`🔍 Getting account info for: ${address}`);
        
        // Get account info
        const accountInfo = await xrplService.client.request({
            command: "account_info",
            account: address
        });
        
        // Get account lines (trust lines) to find RLUSD balance
        const accountLines = await xrplService.client.request({
            command: "account_lines",
            account: address
        });
        
        console.log(`🔍 Found ${accountLines.result.lines.length} trust lines`);
        
        // Debug: Log all trust lines
        accountLines.result.lines.forEach((line, index) => {
            console.log(`📋 Trust line ${index + 1}:`, {
                currency: line.currency,
                account: line.account,
                balance: line.balance,
                limit: line.limit
            });
        });
        
        // Find RLUSD balance
        let rlusdBalance = "0";
        const rlusdLine = accountLines.result.lines.find(line => 
            line.currency === "524C555344000000000000000000000000000000" && line.account === xrplService.rlusdIssuer
        );
        
        if (rlusdLine) {
            rlusdBalance = rlusdLine.balance;
            console.log(`✅ Found RLUSD trust line with balance: ${rlusdBalance}`);
        } else {
            console.log(`❌ No RLUSD trust line found for issuer: ${xrplService.rlusdIssuer}`);
            // Fallback: Check for any RLUSD trust line if the specific issuer is not found
            const anyRlusdLine = accountLines.result.lines.find(line => line.currency === "RLUSD");
            if (anyRlusdLine) {
                rlusdBalance = anyRlusdLine.balance;
                console.log(`⚠️  Found RLUSD with a different issuer (${anyRlusdLine.account}), using its balance: ${rlusdBalance}`);
            }
        }
        
        console.log(`💰 Final RLUSD Balance: ${rlusdBalance}`);
        
        await xrplService.disconnect();
        
        res.json({
            success: true,
            data: {
                address: address,
                xrp_balance: accountInfo.result.account_data.Balance,
                rlusd_balance: rlusdBalance,
                sequence: accountInfo.result.account_data.Sequence,
                account_exists: true
            }
        });
        
    } catch (error) {
        console.error('❌ Error getting account info:', error.message);
        await xrplService.disconnect();
        
        if (error.message.includes('Account not found')) {
            res.json({
                success: true,
                data: {
                    address: null,
                    xrp_balance: "0",
                    rlusd_balance: "0",
                    sequence: 0,
                    account_exists: false
                }
            });
        } else {
            res.status(500).json({ success: false, message: error.message });
        }
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        xrpl_network: process.env.XRPL_NETWORK || 'mainnet',
        bitget_configured: process.env.BITGET_API_KEY !== 'YOUR_BITGET_API_KEY'
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Backend server running on port ${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 XRPL Network: ${process.env.XRPL_NETWORK || 'mainnet'}`);
    console.log(`🏦 Bitget API configured: ${process.env.BITGET_API_KEY !== 'YOUR_BITGET_API_KEY' ? 'Yes' : 'No (using placeholder)'}`);
});



// Note for withdrawal chain safety: Robust frontend validation is crucial.
// Ensure the UI validates the destination_address format against the selected destination_network.
// This prevents sending funds to an incorrect chain, which can lead to loss of funds.




    async getConvertCoins() {
        try {
            const requestPath = 
'/api/v2/convert/currencies
';
            const headers = this._getHeaders(
'GET
', requestPath);

            console.log(`📋 Getting convertable coins...`);

            if (this.api_key === 
"YOUR_BITGET_API_KEY"
) {
                console.log(
"⚠️  Using placeholder API credentials. Replace with real Bitget API credentials in .env file."
);
                return { 
                    code: 
'00000'
, 
                    data: [
                        { coin: 
'RLUSD'
, available: 
'1000'
, maxCcy: 
'1000'
, minCcy: 
'1'
 },
                        { coin: 
'USDC'
, available: 
'5000'
, maxCcy: 
'5000'
, minCcy: 
'1'
 },
                        { coin: 
'BTC'
, available: 
'10'
, maxCcy: 
'10'
, minCcy: 
'0.0001'
 }
                    ]
                };
            }

            const response = await axios.get(`${this.base_url}${requestPath}`, { headers });
            console.log(`✅ Convertable coins retrieved:`, JSON.stringify(response.data, null, 2));
            return response.data;

        } catch (error) {
            console.error(
'❌ Error getting convertable coins:'
, error.response?.data || error.message);
            throw new Error(`Failed to get convertable coins: ${error.response?.data?.msg || error.message}`);
        }
    }





// Endpoint to get convertable coins
app.get(
'/api/convert/coins'
, async (req, res) => {
    try {
        const bitgetService = new BitgetService();
        const coins = await bitgetService.getConvertCoins();
        res.json(coins);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


