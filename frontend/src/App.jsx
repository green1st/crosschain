import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Progress } from '@/components/ui/progress.jsx'
import { ArrowRight, Wallet, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react'
import './App.css'

function App() {
  const [rlusdAmount, setRlusdAmount] = useState('')
  const [selectedNetwork, setSelectedNetwork] = useState('')
  const [xrplSeed, setXrplSeed] = useState('')
  const [destinationAddress, setDestinationAddress] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState('')
  const [transactionStatus, setTransactionStatus] = useState('idle') // idle, processing, success, error
  const [networks, setNetworks] = useState([])
  const [transactionResult, setTransactionResult] = useState(null)

  // Load supported networks on component mount
  useEffect(() => {
    fetchSupportedNetworks()
  }, [])

  const fetchSupportedNetworks = async () => {
    try {
      const response = await fetch('/api/crosschain/supported-networks')
      const data = await response.json()
      if (data.success) {
        setNetworks(data.data)
      }
    } catch (error) {
      console.error('Failed to fetch supported networks:', error)
      // Fallback to default networks
      setNetworks([
        { value: 'ethereum', label: 'Ethereum (ETH)', chain: 'ERC20' },
        { value: 'bsc', label: 'Binance Smart Chain (BNB)', chain: 'BEP20' },
        { value: 'solana', label: 'Solana (SOL)', chain: 'SPL' },
        { value: 'polygon', label: 'Polygon (MATIC)', chain: 'Polygon' },
        { value: 'arbitrum', label: 'Arbitrum (ARB)', chain: 'Arbitrum' },
        { value: 'optimism', label: 'Optimism (OP)', chain: 'Optimism' }
      ])
    }
  }

  const handleCrossChain = async () => {
    if (!rlusdAmount || !selectedNetwork || !xrplSeed || !destinationAddress) {
      alert('Mohon lengkapi semua field')
      return
    }

    setIsProcessing(true)
    setTransactionStatus('processing')
    setProgress(0)
    setTransactionResult(null)

    try {
      // Step 1: Mengirim RLUSD ke Bitget (25%)
      setCurrentStep('Mengirim RLUSD ke Bitget...')
      setProgress(25)
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Step 2: Konversi di Bitget (50%)
      setCurrentStep('Konversi RLUSD ke USDC di Bitget...')
      setProgress(50)
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Step 3: Penarikan USDC ke Jaringan Tujuan (75%)
      setCurrentStep('Penarikan USDC ke jaringan tujuan...')
      setProgress(75)
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Call backend API
      const response = await fetch('/api/crosschain/start-crosschain', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rlusd_amount: rlusdAmount,
          destination_network: selectedNetwork,
          xrpl_seed: xrplSeed,
          destination_address: destinationAddress
        })
      })

      const data = await response.json()

      if (data.success) {
        // Step 4: Selesai (100%)
        setCurrentStep('Transaksi selesai!')
        setProgress(100)
        setTransactionStatus('success')
        setTransactionResult(data.data)
      } else {
        throw new Error(data.error || 'Transaction failed')
      }

    } catch (error) {
      setTransactionStatus('error')
      setCurrentStep(`Terjadi kesalahan: ${error.message}`)
      console.error('CrossChain transaction failed:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const resetForm = () => {
    setRlusdAmount('')
    setSelectedNetwork('')
    setXrplSeed('')
    setDestinationAddress('')
    setProgress(0)
    setCurrentStep('')
    setTransactionStatus('idle')
    setIsProcessing(false)
    setTransactionResult(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">CrossChain Bridge</h1>
          <p className="text-gray-600">Bridge RLUSD to USDC across different networks</p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5" />
              CrossChain Transaction
            </CardTitle>
            <CardDescription>
              Convert your RLUSD to USDC and send to your preferred network
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* RLUSD Amount Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                RLUSD Amount
              </label>
              <Input
                type="number"
                placeholder="Enter RLUSD amount"
                value={rlusdAmount}
                onChange={(e) => setRlusdAmount(e.target.value)}
                disabled={isProcessing}
              />
            </div>

            {/* Network Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Destination Network
              </label>
              <Select value={selectedNetwork} onValueChange={setSelectedNetwork} disabled={isProcessing}>
                <SelectTrigger>
                  <SelectValue placeholder="Select destination network" />
                </SelectTrigger>
                <SelectContent>
                  {networks.map((network) => (
                    <SelectItem key={network.value} value={network.value}>
                      {network.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* XRPL Seed Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                XRPL Seed
              </label>
              <Input
                type="password"
                placeholder="Enter your XRPL seed"
                value={xrplSeed}
                onChange={(e) => setXrplSeed(e.target.value)}
                disabled={isProcessing}
              />
              <p className="text-xs text-gray-500">
                Your seed is used to sign the transaction and is not stored
              </p>
            </div>

            {/* Destination Address */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Destination Address
              </label>
              <Input
                placeholder="Enter destination wallet address"
                value={destinationAddress}
                onChange={(e) => setDestinationAddress(e.target.value)}
                disabled={isProcessing}
              />
            </div>

            {/* Transaction Summary */}
            {rlusdAmount && selectedNetwork && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-2">Transaction Summary</h3>
                <div className="flex items-center justify-between text-sm">
                  <span>From: {rlusdAmount} RLUSD (XRPL)</span>
                  <ArrowRight className="h-4 w-4 text-gray-400" />
                  <span>To: ~{rlusdAmount} USDC ({networks.find(n => n.value === selectedNetwork)?.chain})</span>
                </div>
              </div>
            )}

            {/* Action Button */}
            <Button 
              onClick={handleCrossChain} 
              disabled={isProcessing || !rlusdAmount || !selectedNetwork || !xrplSeed || !destinationAddress}
              className="w-full"
              size="lg"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Start CrossChain Transaction'
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Progress Card */}
        {(isProcessing || transactionStatus !== 'idle') && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {transactionStatus === 'success' && <CheckCircle className="h-5 w-5 text-green-500" />}
                {transactionStatus === 'error' && <AlertCircle className="h-5 w-5 text-red-500" />}
                {transactionStatus === 'processing' && <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />}
                Transaction Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={progress} className="w-full" />
              <div className="text-center">
                <p className="text-sm font-medium text-gray-700">{currentStep}</p>
                <p className="text-xs text-gray-500">{progress}% Complete</p>
              </div>
              
              {transactionStatus === 'success' && transactionResult && (
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-green-600 font-medium">Transaction completed successfully!</p>
                  </div>
                  
                  {/* Transaction Details */}
                  <div className="bg-green-50 p-4 rounded-lg space-y-2">
                    <h4 className="font-medium text-green-800">Transaction Details:</h4>
                    <div className="text-sm text-green-700 space-y-1">
                      <p><strong>Original Amount:</strong> {transactionResult.original_amount} RLUSD</p>
                      <p><strong>Converted Amount:</strong> {transactionResult.converted_amount} USDC</p>
                      <p><strong>Destination Network:</strong> {networks.find(n => n.value === transactionResult.destination_network)?.label}</p>
                      <p><strong>Destination Address:</strong> {transactionResult.destination_address}</p>
                      <p><strong>XRPL Transaction:</strong> {transactionResult.xrpl_transaction}</p>
                      <p><strong>Convert Order ID:</strong> {transactionResult.convert_order_id}</p>
                      <p><strong>Withdraw Order ID:</strong> {transactionResult.withdraw_order_id}</p>
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <Button onClick={resetForm} variant="outline" size="sm">
                      Start New Transaction
                    </Button>
                  </div>
                </div>
              )}
              
              {transactionStatus === 'error' && (
                <div className="text-center space-y-2">
                  <p className="text-red-600 font-medium">Transaction failed. Please try again.</p>
                  <Button onClick={resetForm} variant="outline" size="sm">
                    Try Again
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export default App

