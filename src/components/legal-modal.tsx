"use client";
import Modal from "@/components/modal";

import { X } from "lucide-react";

type LegalType = "cgu" | "privacy" | "legal";

interface Props {
    type: LegalType;
    onClose: () => void;
}

export default function LegalModal({ type, onClose }: Props) {
    const titles: Record<LegalType, string> = {
        cgu: "Conditions Générales d’Utilisation",
        privacy: "Politique de confidentialité",
        legal: "Mentions légales",
    };

    return (
        <Modal title="Informations légales" onClose={onClose} className="max-w-3xl" cardClassName="max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                    {titles[type]}
                </h2>
                <button
                    onClick={onClose}
                    className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                >
                    <X size={18} />
                </button>
            </div>

            <div className="px-6 py-5 overflow-y-auto text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed space-y-4">
                {type === "legal" && <MentionsLegales />}
                {type === "privacy" && <Privacy />}
                {type === "cgu" && <CGU />}
            </div>
        </Modal>
    );
}

function MentionsLegales() {
    return (
        <div className="space-y-4">
            <p>
                <strong>Nom du service :</strong> Nova
            </p>

            <p>
                <strong>Éditeur du site :</strong>
                <br />
                Timeo Bavart
                <br />
                Responsable de la publication : Timeo Bavart
            </p>

            <p>
                <strong>Contact :</strong>
                <br />
                contact@axeno.me
            </p>

            <p>o
                <strong>Hébergement du site :</strong>
                <br />
                OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.
            </p>

            <p className="text-xs text-zinc-500">
                L'éditeur s'efforce d'assurer l'exactitude des informations publiées,
                mais ne saurait être tenu responsable d'erreurs ou d'missions.
            </p>
        </div>
    );
}

function Privacy() {
    return (
        <div className="space-y-5">
            <p>
                Cette politique de confidentialité décrit la manière dont Nova collecte,
                utilise et protège les données personnelles de ses utilisateurs,
                conformément au Règlement Général sur la Protection des Données (RGPD).
            </p>

            <section>
                <h3 className="font-semibold mb-2">Données collectées</h3>
                <ul className="list-disc pl-5 space-y-1">
                    <li>Adresse email</li>
                    <li>Nom d'utilisateur</li>
                    <li>Mot de passe (stocké sous forme hachée avec bcrypt)</li>
                    <li>Liens raccourcis et leurs paramètres</li>
                    <li>Emails autorisés pour les liens privés</li>
                    <li>Adresse IP et User-Agent lors des clics</li>
                </ul>
            </section>

            <section>
                <h3 className="font-semibold mb-2">Utilisation des données</h3>
                <ul className="list-disc pl-5 space-y-1">
                    <li>Fourniture et gestion du service</li>
                    <li>Sécurisation des liens</li>
                    <li>Statistiques et analyse d'utilisation</li>
                    <li>Prévention des abus et fraudes</li>
                </ul>
            </section>

            <section>
                <h3 className="font-semibold mb-2">Partage des données</h3>
                <p>
                    Les données personnelles ne sont ni vendues ni cédées à des tiers.
                </p>
            </section>

            <section>
                <h3 className="font-semibold mb-2">Droits des utilisateurs</h3>
                <p>
                    Vous disposez d'un droit d'accès, de rectification, de suppression et
                    de limitation du traitement de vos données.
                </p>
                <p>
                    Pour toute demande :
                    <br />
                    <span className="font-medium">rgpd@axeno.me</span>
                </p>
            </section>

            <p className="text-xs text-zinc-500">
                Nova utilise uniquement des cookies strictement nécessaires au bon
                fonctionnement du service.
            </p>
        </div>
    );
}

function CGU() {
    return (
        <div className="space-y-5">
            <p>
                Nova est un service de raccourcissement de liens permettant la création
                de liens publics, privés ou protégés par mot de passe.
            </p>

            <section>
                <h3 className="font-semibold mb-2">Accès au service</h3>
                <p>
                    Le service est accessible gratuitement. Certaines fonctionnalités
                    peuvent être réservées aux utilisateurs inscrits ou premium.
                </p>
            </section>

            <section>
                <h3 className="font-semibold mb-2">Responsabilité de l'utilisateur</h3>
                <p>L'utilisateur s'engage à ne pas utiliser le service pour :</p>
                <ul className="list-disc pl-5 space-y-1">
                    <li>Diffuser du contenu illégal</li>
                    <li>Effectuer du phishing, spam ou escroquerie</li>
                    <li>Propager des logiciels malveillants</li>
                    <li>Violer les droits d'autrui</li>
                </ul>
            </section>

            <section>
                <h3 className="font-semibold mb-2">Responsabilité du service</h3>
                <p>
                    Nova ne contrôle pas le contenu des liens raccourcis et ne peut être
                    tenu responsable de leur contenu ou de leurs conséquences.
                </p>
            </section>

            <section>
                <h3 className="font-semibold mb-2">Suspension</h3>
                <p>
                    Nova se réserve le droit de suspendre ou supprimer un lien ou un
                    compte en cas d'abus ou de non-respect des présentes conditions.
                </p>
            </section>

            <p className="text-xs text-zinc-500">
                Les présentes CGU sont soumises au droit français et peuvent être
                modifiées à tout moment.
            </p>
        </div>
    );
}
