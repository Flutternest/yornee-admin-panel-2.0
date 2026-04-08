import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, ChevronDown, ChevronUp, User, Mail, Phone, MapPin, Flag, Calendar } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface ParticipantForm {
  first_name: string; last_name: string; email: string; age: string;
  phone: string; address: string; town: string; country: string;
  race_category_id: string;
}

const emptyParticipant: ParticipantForm = {
  first_name: "", last_name: "", email: "", age: "", phone: "",
  address: "", town: "", country: "Switzerland", race_category_id: "",
};

const RegistrationsManager = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [participants, setParticipants] = useState<ParticipantForm[]>([{ ...emptyParticipant }]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: registrations, isLoading } = useQuery({
    queryKey: ["registrations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("registrations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: allParticipants } = useQuery({
    queryKey: ["registration_participants"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("registration_participants")
        .select("*, race_categories(name_en)");
      if (error) throw error;
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["race_categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("race_categories")
        .select("*")
        .eq("is_active", true);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data: reg, error: regErr } = await supabase
        .from("registrations")
        .insert({
          contact_email: contactEmail,
          contact_phone: contactPhone || null,
          total_participants: participants.length,
        })
        .select()
        .single();
      if (regErr) throw regErr;

      const parts = participants.map((p, i) => ({
        registration_id: reg.id,
        first_name: p.first_name, last_name: p.last_name, email: p.email,
        age: parseInt(p.age), phone: p.phone || null, address: p.address || null,
        town: p.town || null, country: p.country, race_category_id: p.race_category_id,
        is_primary: i === 0,
      }));
      const { error: partErr } = await supabase.from("registration_participants").insert(parts);
      if (partErr) throw partErr;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["registrations"] });
      queryClient.invalidateQueries({ queryKey: ["registration_participants"] });
      setDialogOpen(false);
      setContactEmail(""); setContactPhone("");
      setParticipants([{ ...emptyParticipant }]);
      toast.success("Registration created successfully!");
    },
    onError: (e) => toast.error(e.message),
  });

  const updatePart = (index: number, field: keyof ParticipantForm, value: string) => {
    const updated = [...participants];
    updated[index] = { ...updated[index], [field]: value };
    setParticipants(updated);
  };

  const getParticipants = (regId: string) =>
    allParticipants?.filter((p) => p.registration_id === regId) ?? [];

  const toggleExpand = (id: string) =>
    setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Registrations</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {registrations?.length ?? 0} total registration{registrations?.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0">
              <Plus className="h-4 w-4 mr-2" />
              Add Registration
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Registration</DialogTitle>
            </DialogHeader>
            <div className="space-y-5 pt-1">
              {/* Contact info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Contact Email <span className="text-destructive">*</span></Label>
                  <Input
                    type="email"
                    placeholder="contact@example.com"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Contact Phone</Label>
                  <Input
                    type="tel"
                    placeholder="+41 ..."
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                  />
                </div>
              </div>

              {/* Participants */}
              <div className="space-y-4">
                <p className="text-sm font-semibold text-foreground">Participants</p>
                {participants.map((p, i) => (
                  <div key={i} className="border border-border rounded-lg p-4 space-y-3 bg-muted/30">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground flex items-center gap-2">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        Participant {i + 1}
                        {i === 0 && (
                          <Badge variant="secondary" className="text-[10px] py-0 h-4">Primary</Badge>
                        )}
                      </span>
                      {i > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-destructive hover:text-destructive hover:bg-destructive/10 text-xs"
                          onClick={() => setParticipants(participants.filter((_, idx) => idx !== i))}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">First Name <span className="text-destructive">*</span></Label>
                        <Input value={p.first_name} onChange={(e) => updatePart(i, "first_name", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Last Name <span className="text-destructive">*</span></Label>
                        <Input value={p.last_name} onChange={(e) => updatePart(i, "last_name", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Email <span className="text-destructive">*</span></Label>
                        <Input type="email" value={p.email} onChange={(e) => updatePart(i, "email", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Age <span className="text-destructive">*</span></Label>
                        <Input type="number" min={1} max={120} value={p.age} onChange={(e) => updatePart(i, "age", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Phone</Label>
                        <Input type="tel" value={p.phone} onChange={(e) => updatePart(i, "phone", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Country</Label>
                        <Input value={p.country} onChange={(e) => updatePart(i, "country", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Town</Label>
                        <Input value={p.town} onChange={(e) => updatePart(i, "town", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Address</Label>
                        <Input value={p.address} onChange={(e) => updatePart(i, "address", e.target.value)} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Race Category <span className="text-destructive">*</span></Label>
                      <Select value={p.race_category_id} onValueChange={(v) => updatePart(i, "race_category_id", v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories?.map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.name_en}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => setParticipants([...participants, { ...emptyParticipant }])}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Another Participant
              </Button>
              <Button
                className="w-full"
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? "Creating..." : "Create Registration"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          Loading registrations...
        </div>
      ) : registrations?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 border border-dashed border-border rounded-xl text-center">
          <User className="h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">No registrations yet</p>
          <p className="text-xs text-muted-foreground/60 mt-1">Create the first one using the button above.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="font-semibold text-foreground">Contact Email</TableHead>
                  <TableHead className="font-semibold text-foreground">Phone</TableHead>
                  <TableHead className="font-semibold text-foreground w-28 text-center">Participants</TableHead>
                  <TableHead className="font-semibold text-foreground w-32">Status</TableHead>
                  <TableHead className="font-semibold text-foreground w-36">Registered</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {registrations?.map((reg) => {
                  const parts = getParticipants(reg.id);
                  const isExpanded = expandedId === reg.id;
                  return (
                    <>
                      <TableRow
                        key={reg.id}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isExpanded ? "bg-accent/20" : "hover:bg-muted/30"
                        )}
                        onClick={() => parts.length > 0 && toggleExpand(reg.id)}
                      >
                        <TableCell className="font-medium text-foreground">{reg.contact_email}</TableCell>
                        <TableCell className="text-muted-foreground">{reg.contact_phone || "—"}</TableCell>
                        <TableCell className="text-center">
                          <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
                            {reg.total_participants}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs font-medium border-0",
                              reg.status === "confirmed"
                                ? "bg-green-50 text-green-700"
                                : "bg-muted text-muted-foreground"
                            )}
                          >
                            {reg.status ?? "pending"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" />
                            {format(new Date(reg.created_at), "dd MMM yyyy")}
                          </span>
                        </TableCell>
                        <TableCell>
                          {parts.length > 0 && (
                            <button
                              className="flex items-center justify-center h-6 w-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              aria-label={isExpanded ? "Collapse" : "Expand"}
                            >
                              {isExpanded
                                ? <ChevronUp className="h-4 w-4" />
                                : <ChevronDown className="h-4 w-4" />
                              }
                            </button>
                          )}
                        </TableCell>
                      </TableRow>

                      {/* Expanded participant detail panel */}
                      {isExpanded && parts.length > 0 && (
                        <TableRow key={`${reg.id}-expanded`} className="bg-accent/10 hover:bg-accent/10">
                          <TableCell colSpan={6} className="p-0">
                            <div className="px-6 py-4 border-t border-border/60">
                              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                                Participants ({parts.length})
                              </p>
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                {parts.map((p: any) => (
                                  <div
                                    key={p.id}
                                    className="bg-card rounded-lg border border-border/60 p-4 shadow-sm"
                                  >
                                    {/* Name + primary badge */}
                                    <div className="flex items-start justify-between gap-2 mb-3">
                                      <div>
                                        <p className="text-sm font-semibold text-foreground">
                                          {p.first_name} {p.last_name}
                                        </p>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                          {p.race_categories?.name_en ?? "No category"}
                                        </p>
                                      </div>
                                      {p.is_primary && (
                                        <Badge className="text-[10px] py-0 h-4 shrink-0 bg-primary/10 text-primary border-0 font-semibold">
                                          Primary
                                        </Badge>
                                      )}
                                    </div>
                                    {/* Details grid */}
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                                      <div className="flex items-center gap-1.5 text-muted-foreground">
                                        <Mail className="h-3 w-3 shrink-0" />
                                        <span className="truncate">{p.email}</span>
                                      </div>
                                      {p.phone && (
                                        <div className="flex items-center gap-1.5 text-muted-foreground">
                                          <Phone className="h-3 w-3 shrink-0" />
                                          <span>{p.phone}</span>
                                        </div>
                                      )}
                                      <div className="flex items-center gap-1.5 text-muted-foreground">
                                        <User className="h-3 w-3 shrink-0" />
                                        <span>Age: {p.age}</span>
                                      </div>
                                      {(p.town || p.country) && (
                                        <div className="flex items-center gap-1.5 text-muted-foreground">
                                          <MapPin className="h-3 w-3 shrink-0" />
                                          <span className="truncate">
                                            {[p.town, p.country].filter(Boolean).join(", ")}
                                          </span>
                                        </div>
                                      )}
                                      {p.address && (
                                        <div className="col-span-2 flex items-center gap-1.5 text-muted-foreground">
                                          <Flag className="h-3 w-3 shrink-0" />
                                          <span className="truncate">{p.address}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-border">
            {registrations?.map((reg) => {
              const parts = getParticipants(reg.id);
              const isExpanded = expandedId === reg.id;
              return (
                <div key={reg.id} className="p-4">
                  <div
                    className="flex items-start justify-between gap-2 cursor-pointer"
                    onClick={() => parts.length > 0 && toggleExpand(reg.id)}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{reg.contact_email}</p>
                      {reg.contact_phone && (
                        <p className="text-xs text-muted-foreground mt-0.5">{reg.contact_phone}</p>
                      )}
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-medium border-0 h-5",
                            reg.status === "confirmed"
                              ? "bg-green-50 text-green-700"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {reg.status ?? "pending"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {reg.total_participants} participant{reg.total_participants !== 1 ? "s" : ""}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(reg.created_at), "dd MMM yyyy")}
                        </span>
                      </div>
                    </div>
                    {parts.length > 0 && (
                      <button className="shrink-0 p-1 text-muted-foreground">
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    )}
                  </div>

                  {/* Mobile expanded */}
                  {isExpanded && parts.length > 0 && (
                    <div className="mt-4 space-y-3 pt-3 border-t border-border/60">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Participants
                      </p>
                      {parts.map((p: any) => (
                        <div key={p.id} className="bg-muted/40 rounded-lg p-3 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-foreground">
                              {p.first_name} {p.last_name}
                            </p>
                            {p.is_primary && (
                              <Badge className="text-[10px] py-0 h-4 bg-primary/10 text-primary border-0">
                                Primary
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{p.race_categories?.name_en}</p>
                          <p className="text-xs text-muted-foreground">{p.email}</p>
                          <div className="flex gap-3 text-xs text-muted-foreground flex-wrap">
                            <span>Age: {p.age}</span>
                            {p.phone && <span>{p.phone}</span>}
                            {(p.town || p.country) && (
                              <span>{[p.town, p.country].filter(Boolean).join(", ")}</span>
                            )}
                          </div>
                          {p.address && <p className="text-xs text-muted-foreground">{p.address}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default RegistrationsManager;
