<?php
/** Business (organisation) profiles: what a business tells creators about itself, shown on its briefs. */
declare(strict_types=1);

const BUSINESS_SECTORS = ['Retail and shops', 'Food and drink', 'Hospitality and tourism', 'Agriculture', 'Health and beauty', 'Fashion and textiles', 'Education', 'NGO and development', 'Finance and insurance', 'Technology', 'Manufacturing', 'Media, arts and events', 'Transport and logistics', 'Government', 'Other'];

function find_business(int $userId): ?array
{
    $s = db()->prepare('SELECT * FROM org_profiles WHERE user_id = ?');
    $s->execute([$userId]);
    return $s->fetch() ?: null;
}

/** What the account page edits. A business with no profile yet starts from the account name. */
function business_payload(array $user, ?array $b): array
{
    return [
        'saved' => $b !== null,
        'name' => $b['name'] ?? '',
        'sector' => $b['sector'] ?? '',
        'location' => $b['location'] ?? '',
        'website' => $b['website'] ?? '',
        'about' => $b['about'] ?? '',
        'logo' => !empty($b['logo_key']) ? storage_url($b['logo_key']) : '',
        'contactName' => $user['display_name'],
        'emailVerified' => $user['email_verified_at'] !== null,
        'sectorOptions' => BUSINESS_SECTORS,
    ];
}

/** The public side, as creators see it on a brief. Null when the business hasn't filled it in. */
function business_public(int $userId): ?array
{
    $b = find_business($userId);
    if (!$b) {
        return null;
    }
    return ['name' => $b['name'], 'sector' => $b['sector'], 'location' => $b['location'], 'website' => $b['website'], 'about' => (string)$b['about'], 'logo' => $b['logo_key'] ? storage_url($b['logo_key']) : ''];
}
