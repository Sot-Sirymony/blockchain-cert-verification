import React, { useEffect, useMemo, useState } from 'react';
import { ethers } from 'ethers';
import abi from './abi.json';
import addressData from './contract-address.json';

const backendBase = 'http://localhost:3001';

const defaultForm = {
  certificateId: '',
  studentName: '',
  studentId: '',
  courseName: '',
  issuerName: 'University of Puthisastra'
};

export function App() {
  const [account, setAccount] = useState('');
  const [form, setForm] = useState(defaultForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [verifyHash, setVerifyHash] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [backendHealth, setBackendHealth] = useState(null);
  const [status, setStatus] = useState('Ready');

  const contractAddress = useMemo(() => addressData.address || '', []);

  useEffect(() => {
    fetch(`${backendBase}/health`).then(r => r.json()).then(setBackendHealth).catch(() => {
      setBackendHealth({ ok: false, message: 'Backend unavailable' });
    });

    const params = new URLSearchParams(window.location.search);
    const hash = params.get('hash');
    if (hash) {
      setVerifyHash(hash);
      setTimeout(() => verifyCertificate(hash), 300);
    }
  }, []);

  async function connectWallet() {
    if (!window.ethereum) {
      alert('MetaMask is required.');
      return;
    }

    const provider = new ethers.BrowserProvider(window.ethereum);
    const accounts = await provider.send('eth_requestAccounts', []);
    setAccount(accounts[0]);
    setStatus('Wallet connected');
  }

  async function uploadFile() {
    if (!selectedFile) {
      alert('Select a certificate file first.');
      return null;
    }

    setStatus('Uploading file to backend/IPFS...');
    const data = new FormData();
    data.append('certificate', selectedFile);

    const response = await fetch(`${backendBase}/upload`, {
      method: 'POST',
      body: data
    });
    console.log("IPFS Available:", backendHealth?.ipfs?.available);
    console.log("Backend Health:", backendHealth);
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || 'Upload failed');
    setUploadResult(json);
    setVerifyHash(json.fileHash);
    setStatus(`File uploaded (${json.storageMode})`);
    return json;
  }

  async function issueCertificate() {
    try {
      if (!window.ethereum) throw new Error('MetaMask is required');
      const uploaded = uploadResult || await uploadFile();
      if (!uploaded) return;

      setStatus('Sending transaction...');
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, abi, signer);

      const tx = await contract.issueCertificate(
        form.certificateId,
        form.studentName,
        form.studentId,
        form.courseName,
        form.issuerName,
        uploaded.fileHash,
        uploaded.fileCid || '',
        uploaded.fileUrl
      );

      await tx.wait();
      setStatus(`Certificate issued successfully. Tx: ${tx.hash}`);
      await verifyCertificate(uploaded.fileHash);
    } catch (error) {
      console.error(error);
      setStatus(error.message || 'Issuing failed');
    }
  }

  async function verifyCertificate(hashParam) {
    try {
      const hash = hashParam || verifyHash;
      if (!hash) throw new Error('Enter a hash first');

      setStatus('Verifying certificate on blockchain...');
      const provider = window.ethereum
        ? new ethers.BrowserProvider(window.ethereum)
        : new ethers.JsonRpcProvider('http://127.0.0.1:8545');
      const contract = new ethers.Contract(contractAddress, abi, provider);
      const result = await contract.verifyCertificate(hash);

      const parsed = {
        valid: result[0],
        certificateId: result[1],
        studentName: result[2],
        studentId: result[3],
        courseName: result[4],
        issuerName: result[5],
        fileCid: result[6],
        fileUrl: result[7],
        issuedAt: Number(result[8]),
        issuedBy: result[9]
      };

      setVerifyResult(parsed);
      setStatus(parsed.valid ? 'Certificate is valid' : 'Certificate not found');
    } catch (error) {
      console.error(error);
      setStatus(error.message || 'Verification failed');
    }
  }

  return (
    <div className="page">
      <div className="hero card">
        <div>
          <h1 className="title">Academic Certificate Verification</h1>
          <p className="p">Blockchain: React + Ethereum + Smart Contract + IPFS + QR verification</p>
        </div>
        <button onClick={connectWallet}>{account ? `Connected: ${account.slice(0, 6)}...${account.slice(-4)}` : 'Connect MetaMask'}</button>
      </div>

      <div className="grid">
        <section className="card">
          <h2>1. Upload & Issue Certificate</h2>
          <div className="form-grid">
            <input placeholder="Certificate ID" value={form.certificateId} onChange={e => setForm({ ...form, certificateId: e.target.value })} />
            <input placeholder="Student Name" value={form.studentName} onChange={e => setForm({ ...form, studentName: e.target.value })} />
            <input placeholder="Student ID" value={form.studentId} onChange={e => setForm({ ...form, studentId: e.target.value })} />
            <input placeholder="Course Name" value={form.courseName} onChange={e => setForm({ ...form, courseName: e.target.value })} />
            <input placeholder="Issuer Name" value={form.issuerName} onChange={e => setForm({ ...form, issuerName: e.target.value })} />
            <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e => setSelectedFile(e.target.files?.[0] || null)} />
          </div>
          <div className="button-row">
            <button onClick={uploadFile}>Upload File</button>
            <button onClick={issueCertificate}>Issue Certificate</button>
          </div>

          {uploadResult && (
            <div className="result-box">
              <h3>Uploaded File Info</h3>
              <p><strong>SHA-256 Hash:</strong> {uploadResult.fileHash}</p>
              <p><strong>Storage Mode:</strong> {uploadResult.storageMode}</p>
              <p><strong>IPFS CID:</strong> {uploadResult.fileCid || 'Not available'}</p>
              <p><strong>File URL:</strong> <a href={uploadResult.fileUrl} target="_blank" rel="noreferrer">Open file</a></p>
              <p><strong>Verify URL:</strong> <a href={uploadResult.verifyUrl} target="_blank" rel="noreferrer">Open verify page</a></p>
              {uploadResult.qrCodeDataUrl && <img className="qr" src={uploadResult.qrCodeDataUrl} alt="QR Code" />}
              {uploadResult.ipfsError && <p className="warning">IPFS note: {uploadResult.ipfsError}</p>}
            </div>
          )}
        </section>

        <section className="card">
          <h2>2. Verify Certificate</h2>
          <div className="verify-row">
            <input placeholder="Enter certificate file hash" value={verifyHash} onChange={e => setVerifyHash(e.target.value)} />
            <button onClick={() => verifyCertificate()}>Verify</button>
          </div>

          {verifyResult && (
            <div className="result-box">
              <p><strong>Status:</strong> {verifyResult.valid ? 'Valid certificate' : 'Invalid / Not found'}</p>
              {verifyResult.valid && (
                <>
                  <p><strong>Certificate ID:</strong> {verifyResult.certificateId}</p>
                  <p><strong>Student:</strong> {verifyResult.studentName}</p>
                  <p><strong>Student ID:</strong> {verifyResult.studentId}</p>
                  <p><strong>Course:</strong> {verifyResult.courseName}</p>
                  <p><strong>Issuer:</strong> {verifyResult.issuerName}</p>
                  <p><strong>IPFS CID:</strong> {verifyResult.fileCid || 'Not stored'}</p>
                  <p><strong>File:</strong> <a href={verifyResult.fileUrl} target="_blank" rel="noreferrer">Open certificate file</a></p>
                  <p><strong>Issued By:</strong> {verifyResult.issuedBy}</p>
                  <p><strong>Issued At:</strong> {verifyResult.issuedAt ? new Date(verifyResult.issuedAt * 1000).toLocaleString() : '-'}</p>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <h2>System Status</h2>
        <p><strong>Contract Address:</strong> {contractAddress || 'Deploy contract first'}</p>
        <p><strong>Backend:</strong> {backendHealth?.message || 'Loading...'}</p>
        <p><strong>IPFS:</strong> {backendHealth?.ipfs?.available ? `Connected (${backendHealth.ipfs.version})` : 'Unavailable'}</p>
        <p><strong>Status:</strong> {status}</p>
      </section>
    </div>
  );
}

export default App;
