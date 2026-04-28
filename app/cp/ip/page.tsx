'use client';

import { useState, useEffect } from 'react';
import CPLayout from '@/app/cp/components/layout/CPLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Badge } from '@/app/components/ui/badge';
import { Alert, AlertDescription } from '@/app/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Network, Activity, Globe, Eye, Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';

interface IPAssignment {
  id: string;
  ipAddress: string;
  subnetMask: string;
  gateway: string;
  macAddress?: string;
  reverseDNS?: string;
  isActive: boolean;
  assignedAt: string;
  notes?: string;
  service?: {
    id: string;
    name: string;
    type: string;
    status: string;
  };
}

export default function UserIPPage() {
  const [assignments, setAssignments] = useState<IPAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('assignments');
  const [searchTerm, setSearchTerm] = useState('');

  const sidebarItems = GeneralNavigation();
  const quickActions = GeneralQuickActions();

  // Validation function for IPv4 and IPv6 addresses
  const isValidIPCharacter = (value: string): boolean => {
    // Allow empty string for clearing
    if (value === '') return true;
    
    // Regular expression that allows:
    // IPv4: digits, dots, and CIDR notation (/ and digits)
    // IPv6: hex digits (0-9, a-f, A-F), colons, and CIDR notation
    // Also allow MAC addresses (hex + colons/hyphens)
    const ipPattern = /^[0-9a-fA-F:.\-/]*$/;
    return ipPattern.test(value);
  };

  const handleSearchChange = (value: string) => {
    if (isValidIPCharacter(value)) {
      setSearchTerm(value);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const assignmentsRes = await fetch('/api/user/ipv4/assignments');

      if (assignmentsRes.ok) {
        const assignmentsData = await assignmentsRes.json();
        setAssignments(assignmentsData.assignments || []);
      } else {
        toast.error('IP-Zuweisungen konnten nicht abgerufen werden');
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Daten konnten nicht abgerufen werden');
    } finally {
      setLoading(false);
    }
  };

  const filteredAssignments = assignments.filter(assignment =>
    assignment.ipAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
    assignment.macAddress?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    assignment.reverseDNS?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <CPLayout
      title="IP-Verwaltung"
      description="Verwalten Sie Ihre IP-Zuweisungen und Traffic-Statistiken"
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              IP-Verwaltung
            </h1>
            <p className="text-gray-400 mt-1">Übersicht über Ihre IP-Adressen und Netzwerkstatistiken</p>
          </div>
          <Button
            onClick={fetchData}
            size="lg"
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
          >
            <RefreshCw className="w-5 h-5" />
            Aktualisieren
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-blue-600/20 to-blue-800/20 border-blue-500/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400 mb-1">IP-Zuweisungen</p>
                  <p className="text-2xl font-bold text-blue-400">
                    {assignments.length}
                  </p>
                </div>
                <Network className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-600/20 to-green-800/20 border-green-500/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400 mb-1">Aktive IPs</p>
                  <p className="text-2xl font-bold text-green-400">
                    {assignments.filter(a => a.isActive).length}
                  </p>
                </div>
                <Globe className="w-8 h-8 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 border-purple-500/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400 mb-1">MAC-Adressen</p>
                  <p className="text-2xl font-bold text-purple-400">
                    {assignments.filter(a => a.macAddress).length}
                  </p>
                </div>
                <Activity className="w-8 h-8 text-purple-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <Card className="border-gray-800/50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>IP-Übersicht</CardTitle>
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="IPs durchsuchen..."
                      value={searchTerm}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      className="w-64 bg-gray-800 border-gray-700 text-gray-100 placeholder:text-gray-500"
                    />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <TabsContent value="assignments" className="space-y-4">
                {filteredAssignments.length === 0 ? (
                  <Alert className="border-transparent bg-gray-900/50">
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>
                      {searchTerm ? 'Keine passenden IP-Zuweisungen gefunden.' : 'Sie haben noch keine IP-Zuweisungen.'}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="grid gap-4">
                    {filteredAssignments.map((assignment) => (
                      <Card key={assignment.id} className="">
                        <CardContent className="p-6">
                          <div className="flex justify-between items-start">
                            <div className="space-y-3 flex-1">
                              <div className="flex items-center gap-3">
                                <Network className="w-5 h-5 text-blue-400" />
                                <span className="font-mono text-xl font-medium text-gray-100">
                                  {assignment.ipAddress}
                                </span>
                                <Badge variant={assignment.isActive ? 'default' : 'secondary'}>
                                  {assignment.isActive ? 'Aktiv' : 'Inaktiv'}
                                </Badge>
                              </div>
                              
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                                <div>
                                  <p className="text-gray-400 mb-1">Gateway</p>
                                  <p className="font-mono text-gray-300">{assignment.gateway}</p>
                                </div>
                                <div>
                                  <p className="text-gray-400 mb-1">Subnetz-Maske</p>
                                  <p className="font-mono text-gray-300">{assignment.subnetMask}</p>
                                </div>
                                {assignment.macAddress && (
                                  <div>
                                    <p className="text-gray-400 mb-1">MAC-Adresse</p>
                                    <p className="font-mono text-gray-300">{assignment.macAddress}</p>
                                  </div>
                                )}
                                {assignment.reverseDNS && (
                                  <div>
                                    <p className="text-gray-400 mb-1">Reverse DNS</p>
                                    <p className="font-mono text-gray-300">{assignment.reverseDNS}</p>
                                  </div>
                                )}
                                {assignment.service && (
                                  <div>
                                    <p className="text-gray-400 mb-1">Service</p>
                                    <Badge variant="outline">{assignment.service.name}</Badge>
                                  </div>
                                )}
                              </div>


                              <div className="text-xs text-gray-500">
                                Zugewiesen: {new Date(assignment.assignedAt).toLocaleString('de-DE')}
                              </div>
                            </div>
                            <div className="flex gap-2 ml-4">
                              <Button size="sm" variant="outline">
                                <Eye className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </CardContent>
          </Card>
        </Tabs>
      </div>
    </CPLayout>
  );
}

