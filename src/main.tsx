import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Layout, Card, Button, Upload, Modal, Input, message, Spin, Typography } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { Settings } from 'lucide-react';
import { invoke } from '@tauri-apps/api/tauri';
import { save, open } from '@tauri-apps/api/dialog';
import { writeBinaryFile } from '@tauri-apps/api/fs';
import jsPDF from 'jspdf';
import 'antd/dist/reset.css';

const { Header, Content } = Layout;
const { Title } = Typography;

const App = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [filePath, setFilePath] = useState<string | null>(null);
  const [auditResults, setAuditResults] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleApiSave = () => {
    if (!apiKey.trim()) {
      message.error('Please enter your Gemini API Key');
      return;
    }
    // Store API key temporarily in component state only
    // Do not persist sensitive API keys in localStorage due to XSS vulnerability
    message.success('API Key saved for this session');
    setIsModalOpen(false);
  };

  // Do not load key on startup for security reasons
  // API key should be entered each session
  React.useEffect(() => {
    // Optionally, we could implement a secure backend storage solution
    // but for now, we'll require the user to enter the key each time
  }, []);

  const runAudit = async () => {
    console.log('SELECTED_PATH:', filePath); // Debug logging to see the actual path being passed
    if (!filePath) {
      message.error('Please select a configuration file first');
      return;
    }
    if (!apiKey) {
      message.error('Please enter your API Key in Settings');
      setIsModalOpen(true);
      return;
    }
    setLoading(true);
    setAuditResults(null);
    try {
      // ACTUAL CALL TO RUST
      const results = await invoke('run_audit', { filePath, apiKey });
      setAuditResults(results as string);
      message.success('Audit completed successfully!');
    } catch (error) {
      console.error(error);
      message.error(`Audit Failed: ${error}`);
    }
    setLoading(false);
  };

  const exportPDF = async () => {
    if (!auditResults) {
      message.error('Please run an audit first');
      return;
    }
    try {
      const pdf = new jsPDF();
      pdf.setFontSize(16);
      pdf.text('CCR Security Auditor Report', 10, 10);
      pdf.setFontSize(10);
      // Split text to fit page
      const splitText = pdf.splitTextToSize(auditResults, 180);
      pdf.text(splitText, 10, 20);

      const pdfBlob = pdf.output('arraybuffer');
      const uint8Array = new Uint8Array(pdfBlob);

      const savePath = await save({
        defaultPath: 'CCR_Audit_Results.pdf',
        filters: [{ name: 'PDF', extensions: ['pdf'] }]
      });

      if (savePath) {
        await writeBinaryFile(savePath, uint8Array);
        message.success('PDF exported successfully');
      }
    } catch (e) {
      message.error('PDF Export Failed: ' + e);
    }
  };

  const handleFileChange = async (info: any) => {
    if (info.file.status === 'done') {
      // For Tauri applications, the file path should be available via the original file object
      // Prioritize the path property if available, otherwise fall back to name
      const originFileObj = info.file.originFileObj;
      if (originFileObj) {
        // Ensure we get the absolute path from Tauri if available
        const fullPath = originFileObj.path || originFileObj.name;

        // When using Ant Design Upload in Tauri, the path is sometimes just the filename or missing.
        // If we don't have a valid absolute path (C:\...), we must use Tauri's API to get the correct path.
        if (fullPath && (fullPath.includes(':\\') || fullPath.startsWith('/'))) {
          setFilePath(fullPath);
          const fileName = typeof fullPath === 'string' ?
            fullPath.split('\\').pop()?.split('/').pop() || fullPath :
            info.file.name;
          message.success(`${fileName} file uploaded successfully`);
        } else {
          // If the path is not an absolute path, this is likely a web file object, not a Tauri one
          // In this case, we should rely on the native dialog instead
          message.warning('File path not available as absolute path. Please use the "Select File with Native Dialog" button for proper file access.');
        }
      }
    } else if (info.file.status === 'error') {
      message.error(`${info.file.name} file upload failed.`);
    }
  };

  // Function to handle native file selection
  const selectFile = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [{
          name: 'Configuration Files',
          extensions: ['json', 'yaml', 'yml', 'toml', 'env', 'txt', 'xml', 'ini', 'conf', 'cfg']
        }]
      });

      if (selected) {
        // Convert to string if it's an array (though multiple is false)
        const filePath = Array.isArray(selected) ? selected[0] : selected;
        setFilePath(filePath);

        // Extract just the filename for display
        const fileName = filePath.split('\\').pop()?.split('/').pop() || 'unknown';
        message.success(`File selected: ${fileName}`);
      }
    } catch (error) {
      console.error('Error selecting file:', error);
      message.error('File selection cancelled or failed.');
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{
        background: '#1677ff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 40px'
      }}>
        <Title level={3} style={{ color: 'white', margin: 0 }}>
          CCR Security Auditor
        </Title>
        <Button
          type="text"
          icon={<Settings size={20} color="white" />}
          onClick={() => setIsModalOpen(true)}
          style={{ color: 'white', fontSize: '18px' }}
        >
          API Settings
        </Button>
      </Header>

      <Content style={{
        padding: '24px',
        margin: '16px auto',
        maxWidth: '1000px',
        width: '100%'
      }}>
        <Card
          title="Security Audit Configuration"
          style={{ width: '100%' }}
          extra={
            <div style={{ color: '#8c8c8c', fontSize: '14px' }}>
              {filePath ? `Selected: ${filePath}` : 'No configuration file selected'}
            </div>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Upload area with native dialog only on button click - removing click handler from drag area to prevent duplicate dialogs */}
            <Upload.Dragger
              name="config"
              multiple={false}
              onChange={handleFileChange}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files.length > 0) {
                  const file = e.dataTransfer.files[0];
                  // Check for Tauri-specific path property which contains the absolute path
                  const tauriPath = (file as any).path;

                  if (tauriPath) {
                    // Use the absolute path from Tauri
                    setFilePath(tauriPath);
                    message.success(`File dropped: ${file.name}`);
                  } else {
                    // If Tauri path is not available, inform user about OS restriction
                    message.error('Drag & Drop is restricted by OS, please use Native Dialog');
                  }
                }
              }}
              accept=".json,.yaml,.yml,.toml,.env,.txt,.xml,.toml,.ini,.conf,.cfg"
            >
              <p className="ant-upload-drag-icon">
                <UploadOutlined style={{ fontSize: 48 }} />
              </p>
              <p className="ant-upload-text">Click or drag a configuration file to this area</p>
              <p className="ant-upload-hint">
                Support for JSON, YAML, TOML, ENV, TXT, XML, INI, CONF, and CFG files
              </p>
            </Upload.Dragger>
            <div style={{ textAlign: 'center', marginTop: '10px' }}>
              <Button type="primary" onClick={selectFile}>
                Select File with Native Dialog
              </Button>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Button
                type="primary"
                size="large"
                loading={loading}
                onClick={runAudit}
                disabled={!filePath}
                style={{ flex: 1, minWidth: '200px' }}
              >
                Run Security Audit
              </Button>

              <Button
                type="default"
                size="large"
                onClick={exportPDF}
                disabled={!auditResults}
                style={{ flex: 1, minWidth: '200px' }}
              >
                Export to PDF
              </Button>
            </div>

            {loading && (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <Spin size="large" />
                <p>Analyzing configuration with Gemini AI...</p>
              </div>
            )}

            {auditResults && (
              <Card title="Audit Results" type="inner">
                <pre style={{
                  whiteSpace: 'pre-wrap',
                  wordWrap: 'break-word',
                  maxHeight: '400px',
                  overflowY: 'auto',
                  backgroundColor: '#f5f5f5',
                  padding: '16px',
                  borderRadius: '4px'
                }}>
                  {auditResults}
                </pre>
              </Card>
            )}
          </div>
        </Card>
      </Content>

      <Modal
        title="Gemini API Key Configuration"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={handleApiSave}
        okText="Save API Key"
      >
        <Input.Password
          placeholder="Enter your Gemini API key"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          style={{ marginTop: 16 }}
        />
        <p style={{ marginTop: 8, fontSize: '12px', color: '#8c8c8c' }}>
          Your API key will be used only for this session and not stored permanently for security reasons.
        </p>
      </Modal>
    </Layout>
  );
};

ReactDOM.createRoot(document.getElementById('app') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);