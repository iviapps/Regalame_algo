using MakeAWish.Application.Abstractions;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IAppDbContext
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Wish> Wishes => Set<Wish>();
    public DbSet<WishLink> WishLinks => Set<WishLink>();
    public DbSet<WishImage> WishImages => Set<WishImage>();
    public DbSet<WishList> WishLists => Set<WishList>();
    public DbSet<WishListItem> WishListItems => Set<WishListItem>();
    public DbSet<ListAccessRule> ListAccessRules => Set<ListAccessRule>();
    public DbSet<Friendship> Friendships => Set<Friendship>();
    public DbSet<Circle> Circles => Set<Circle>();
    public DbSet<CircleMember> CircleMembers => Set<CircleMember>();
    public DbSet<WishReservation> WishReservations => Set<WishReservation>();
    public DbSet<WishFavorite> WishFavorites => Set<WishFavorite>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Invitation> Invitations => Set<Invitation>();
    public DbSet<PasswordReset> PasswordResets => Set<PasswordReset>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.ToTable("users");
            e.Property(u => u.Username).HasMaxLength(30);
            e.Property(u => u.DisplayName).HasMaxLength(60);
            e.Property(u => u.Email).HasMaxLength(254);
            e.Property(u => u.AvatarUrl).HasMaxLength(2048);
            e.HasIndex(u => u.Username).IsUnique();
            e.HasIndex(u => u.Email).IsUnique();
        });

        b.Entity<Invitation>(e =>
        {
            e.ToTable("invitations");
            e.Property(i => i.CodeHash).HasMaxLength(64);
            e.Property(i => i.Note).HasMaxLength(60);
            e.HasIndex(i => i.CodeHash).IsUnique();
            e.HasIndex(i => i.InviterId);
            e.HasOne(i => i.Inviter).WithMany().HasForeignKey(i => i.InviterId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(i => i.UsedBy).WithMany().HasForeignKey(i => i.UsedById).OnDelete(DeleteBehavior.SetNull);
        });

        b.Entity<PasswordReset>(e =>
        {
            e.ToTable("password_resets");
            e.Property(r => r.CodeHash).HasMaxLength(64);
            e.HasIndex(r => r.CodeHash).IsUnique();
            e.HasIndex(r => r.UserId);
            e.HasOne(r => r.User).WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Wish>(e =>
        {
            e.ToTable("wishes");
            e.Property(w => w.Title).HasMaxLength(120);
            e.Property(w => w.Description).HasMaxLength(2000);
            e.Property(w => w.Notes).HasMaxLength(500);
            e.Property(w => w.Category).HasMaxLength(32);
            e.Property(w => w.Price).HasPrecision(12, 2);
            e.Property(w => w.Currency).HasMaxLength(3).IsFixedLength();
            e.HasOne(w => w.Owner).WithMany(u => u.Wishes).HasForeignKey(w => w.OwnerId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(w => w.Links).WithOne().HasForeignKey(l => l.WishId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(w => w.Images).WithOne().HasForeignKey(i => i.WishId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(w => new { w.OwnerId, w.CreatedAt });
            e.HasIndex(w => w.Tags).HasMethod("gin");
        });

        b.Entity<WishLink>(e =>
        {
            e.ToTable("wish_links");
            e.Property(l => l.Url).HasMaxLength(2048);
            e.Property(l => l.Store).HasMaxLength(60);
            e.Property(l => l.Price).HasPrecision(12, 2);
        });

        b.Entity<WishImage>(e =>
        {
            e.ToTable("wish_images");
            e.Property(i => i.Url).HasMaxLength(2048);
        });

        b.Entity<WishList>(e =>
        {
            e.ToTable("wish_lists");
            e.Property(l => l.Title).HasMaxLength(80);
            e.Property(l => l.Description).HasMaxLength(500);
            e.Property(l => l.Occasion).HasMaxLength(40);
            e.Property(l => l.CoverImageUrl).HasMaxLength(2048);
            e.HasOne(l => l.Owner).WithMany(u => u.Lists).HasForeignKey(l => l.OwnerId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(l => new { l.OwnerId, l.Visibility });
        });

        b.Entity<WishListItem>(e =>
        {
            e.ToTable("wish_list_items");
            e.HasKey(i => new { i.WishListId, i.WishId });
            e.HasOne(i => i.WishList).WithMany(l => l.Items).HasForeignKey(i => i.WishListId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(i => i.Wish).WithMany(w => w.ListItems).HasForeignKey(i => i.WishId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(i => i.WishId);
        });

        b.Entity<Friendship>(e =>
        {
            e.ToTable("friendships");
            e.HasOne(f => f.Requester).WithMany().HasForeignKey(f => f.RequesterId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(f => f.Addressee).WithMany().HasForeignKey(f => f.AddresseeId).OnDelete(DeleteBehavior.Cascade);
            // Una sola fila por par y sentido; el sentido inverso lo controla la aplicación.
            e.HasIndex(f => new { f.RequesterId, f.AddresseeId }).IsUnique();
            e.HasIndex(f => f.AddresseeId);
        });

        b.Entity<Circle>(e =>
        {
            e.ToTable("circles");
            e.Property(c => c.Name).HasMaxLength(40);
            e.HasOne(c => c.Owner).WithMany().HasForeignKey(c => c.OwnerId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(c => c.Members).WithOne(m => m.Circle).HasForeignKey(m => m.CircleId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(c => c.OwnerId);
        });

        b.Entity<CircleMember>(e =>
        {
            e.ToTable("circle_members");
            e.HasKey(m => new { m.CircleId, m.UserId });
            e.HasOne(m => m.Member).WithMany().HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(m => m.UserId);
        });

        b.Entity<ListAccessRule>(e =>
        {
            e.ToTable("list_access_rules", t => t.HasCheckConstraint(
                "ck_list_access_rules_one_subject",
                "(\"SubjectUserId\" IS NULL) <> (\"SubjectCircleId\" IS NULL)"));
            e.HasOne(r => r.WishList).WithMany(l => l.AccessRules).HasForeignKey(r => r.WishListId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(r => r.SubjectUser).WithMany().HasForeignKey(r => r.SubjectUserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(r => r.SubjectCircle).WithMany().HasForeignKey(r => r.SubjectCircleId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(r => r.WishListId);
        });

        b.Entity<WishReservation>(e =>
        {
            e.ToTable("wish_reservations");
            e.HasKey(r => r.WishId);
            e.HasOne(r => r.Wish).WithOne().HasForeignKey<WishReservation>(r => r.WishId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(r => r.User).WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(r => r.UserId);
        });

        b.Entity<WishFavorite>(e =>
        {
            e.ToTable("wish_favorites");
            e.HasKey(f => new { f.UserId, f.WishId });
            e.HasOne(f => f.User).WithMany().HasForeignKey(f => f.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(f => f.Wish).WithMany().HasForeignKey(f => f.WishId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<RefreshToken>(e =>
        {
            e.ToTable("refresh_tokens");
            e.Property(t => t.TokenHash).HasMaxLength(64);
            e.HasIndex(t => t.TokenHash).IsUnique();
            e.HasOne(t => t.User).WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
